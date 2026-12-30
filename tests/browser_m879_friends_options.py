"""Source oracle QA for the native Dark Friends option popup.

UI is exercised in headless Chrome. Relation actions are replaced in memory by
capture-only callbacks; the HTTP guard aborts every POST/PUT/PATCH/DELETE.
"""
import asyncio
import json
import mimetypes
import os
import secrets
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import async_playwright
from browser_dark_shop_native import BASE, GUARD

OUT = Path(os.getenv('M879_QA_OUTPUT', r'E:\ToolLo\KiemTien\reports\bangbang-team\m879\friends-options'))
LOCAL_ROOT = Path(os.getenv('M879_LOCAL_ROOT', str(Path(__file__).resolve().parents[1])))
M8_UI_ROOT = Path(os.getenv('M879_M8_UI_ROOT', '')) if os.getenv('M879_M8_UI_ROOT') else None
LOCAL_UI = os.getenv('M879_LOCAL_UI') == '1'
EXPECT_NATIVE = os.getenv('M879_EXPECT_NATIVE', '1') == '1'
EXPECTED_BUILD = os.getenv('M879_EXPECT_BUILD')
SIZES = ((1280, 800), (1024, 768), (800, 600))
if os.getenv('M879_QA_SINGLE') == '1':
    SIZES = SIZES[:1]


def player(ident, name, *, friend=False, blocked=False, online=True):
    return {'id': ident, 'profileId': ident, 'charUuid': f'qa-char-{ident}',
            'name': name, 'level': 20, 'online': online,
            'isFriend': friend, 'blocked': blocked}


async def main():
    sys.stdout.reconfigure(encoding='utf-8')
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'base': BASE, 'local_ui': LOCAL_UI, 'local_root': str(LOCAL_ROOT),
              'build': None, 'errors': [], 'blockedWrites': [], 'viewports': []}
    friend = player(9810101, 'M879 QA Friend', friend=True)
    friend['guildName'] = ''
    blocked = player(9810102, 'M879 QA Blocked', blocked=True, online=False)
    candidate = player(9810103, 'M879 QA Candidate')
    occupied = player(9810104, 'M879 QA Occupied')
    late_guild = player(9810105, 'M879 QA Late Guild')
    status = {'success': True, 'profileId': None, 'guildMemberIds': [],
              'mentors': [candidate, occupied, late_guild], 'friends': [friend], 'blocked': [blocked]}

    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True,
                                          args=['--mute-audio'])
        context = await browser.new_context(viewport={'width': 1280, 'height': 800})

        async def quiet(route):
            path = urlsplit(route.request.url).path.lower()
            if route.request.resource_type == 'media' or path.endswith((
                    '.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.opus', '.mp4', '.webm')):
                await route.abort()
            else:
                await route.continue_()

        async def local_html(route):
            rel = urlsplit(route.request.url).path.lstrip('/')
            if rel.endswith('/'):
                rel += 'index.html'
            local = (M8_UI_ROOT / 'www' / Path(rel)
                     if rel == 'html5/m8_ui.js' and M8_UI_ROOT else LOCAL_ROOT / 'www' / Path(rel))
            if rel.startswith('html5/') and local.is_file():
                body = local.read_bytes()
                if rel.endswith('/app.js'):
                    body += b'\nwindow.__bbqa={client,outsideUI};'
                await route.fulfill(status=200,
                    content_type=mimetypes.guess_type(local.name)[0] or 'application/octet-stream',
                    headers={'Cache-Control': 'no-store'}, body=body)
                return
            await route.continue_()

        async def instrument(route):
            response = await route.fetch()
            await route.fulfill(response=response,
                                body=(await response.text()) + '\nwindow.__bbqa={client,outsideUI};')

        async def status_fixture(route):
            await route.fulfill(status=200, content_type='application/json',
                                headers={'Cache-Control': 'no-store'},
                                body=json.dumps(status))

        async def search_fixture(route):
            query = (parse_qs(urlsplit(route.request.url).query).get('q') or [''])[0]
            if query == 'M879 QA Late' or query == 'M879 QA Session':
                await asyncio.sleep(0.3)
            players = [candidate]
            owner = status['profileId']
            if query == 'M879 QA Missing':
                players = []
            elif query == 'M879 QA Multiple':
                players = [candidate, player(9810104, 'M879 QA Multiple')]
            elif query == 'M879 QA Foreign':
                owner = int(status['profileId']) + 1
            await route.fulfill(status=200, content_type='application/json',
                                headers={'Cache-Control': 'no-store'},
                                body=json.dumps({'success': True, 'profileId': owner,
                                                 'players': players}))

        async def block_writes(route):
            if route.request.method.upper() in {'POST', 'PUT', 'PATCH', 'DELETE'}:
                report['blockedWrites'].append(urlsplit(route.request.url)._replace(query='').geturl())
                await route.abort()
            else:
                await route.continue_()

        await context.route('**/*', quiet)
        if LOCAL_UI:
            await context.route('**/html5/**', local_html)
        else:
            await context.route('**/app.js?*', instrument)
        await context.route('**/api/friends/search*', search_fixture)
        await context.route('**/api/netzone-social/action', block_writes)

        user = 'qa_m879_' + str(int(time.time())) + secrets.token_hex(2)
        password = secrets.token_urlsafe(20)
        registration = await context.request.post(BASE + '/api/register', data={
            'username': user, 'password': password, 'confirmPassword': password})
        assert registration.status == 200 and (await registration.json()).get('success'), \
            'QA account registration failed'

        page = await context.new_page()
        page.on('pageerror', lambda e: report['errors'].append(str(e)[:300]))
        await page.goto(BASE + '/html5/', wait_until='domcontentloaded', timeout=45_000)
        await page.get_by_test_id('m8-pvp').wait_for(timeout=120_000)
        await page.wait_for_function(
            "()=>window.__bbqa?.client?.state.phase==='ready'&&!__bbqa.client.state.play.busy",
            timeout=60_000)
        await page.evaluate(GUARD)
        await page.evaluate("async()=>await __bbqa.outsideUI.navigate('friends')")
        await page.wait_for_function(
            "()=>__bbqa.outsideUI.screen==='friends'&&__bbqa.outsideUI.controller?.data&&!__bbqa.outsideUI.controller.loading",
            timeout=45_000)
        report['build'] = await page.evaluate(
            "()=>document.querySelector('meta[name=bb-runtime-build]')?.content||null")
        if EXPECTED_BUILD:
            assert report['build'] == EXPECTED_BUILD, (EXPECTED_BUILD, report['build'])
        status['profileId'] = await page.evaluate('()=>__bbqa.outsideUI.controller.accountId')
        await context.route('**/api/netzone-social/status', status_fixture)
        install_fixture = r'''s=>{
          const c=__bbqa.outsideUI.controller;
          window.__m879Actions=[];window.__m879Whispers=[];window.__m879Invites=[];window.__m879GuildActions=[];
          c.data=structuredClone(s);c.group='friends';c.openGroups=new Set(['mentors','friends','blocked']);
          c.searchInput.value='';c.renderList();c.native.layout();
          c.perform=async p=>{const payload={...p,operationId:p.operationId||`qa-operation-${window.__m879Actions.length+1}`};window.__m879Actions.push(structuredClone(payload));const receipt={operationId:payload.operationId,message:'QA captured',rewards:[]};c.showReceipt(receipt);return {success:true,receipt,status:c.data}};
          c.onWhisper=p=>window.__m879Whispers.push(p.id);
          c.onInvite=id=>window.__m879Invites.push(id);
          c.client.state.account.teams=[{teamId:7788}];
          c.client.guildAction=async(a,p)=>{window.__m879GuildActions.push([a,structuredClone(p)]);return {success:true}};
          window.__m879PublicCalls=[];c.client.publicQuery=async(_path,params)=>{const id=Number(params?.charoid);window.__m879PublicCalls.push(id);if(id===9810102)return {account_oid:id+1,guild_id:0,guild_name:'',team_name:''};if(id===9810104)return {account_oid:id,guild_id:45,guild_name:'Guild Đã Có',team_name:''};if(id===9810105){await new Promise(resolve=>setTimeout(resolve,180));return {account_oid:id,guild_id:0,guild_name:'',team_name:''};}return {account_oid:id,guild_id:0,guild_name:'',team_name:''};};
        }'''

        inspect = r'''()=>{
          const c=__bbqa.outsideUI.controller;
          const all=[...document.querySelectorAll('[data-component="FriendsOptionFrame"],.dark-player-options')];
          const panel=all.find(x=>!x.hidden&&getComputedStyle(x).display!=='none')||null;
          const visible=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
          const buttons=panel?[...panel.querySelectorAll('[data-native-id^="btn"]')].map(b=>({
            id:b.dataset.nativeId,visible:visible(b),disabled:!!b.disabled,text:b.textContent.trim(),
            props:b._native?.description?.properties||null,
            nativeClass:b.dataset.nativeClass||b.dataset.component||null})):[];
          const props=panel?._native?.description?.properties||{};
          return {panelPresent:!!panel,tag:panel?.tagName||null,role:panel?.getAttribute('role')||null,
            ariaLabel:panel?.getAttribute('aria-label')||'',className:panel?.className||'',
            legacyDialogPresent:!!document.querySelector('.m831-shade'),
            component:panel?.dataset.component||null,geometry:{x:props.x,y:props.y,width:props.width,height:props.height},
            buttons,activeTag:document.activeElement?.tagName||null,
            activePeerId:document.activeElement?.dataset?.peerId||null,
            selected:[...c.viewport.querySelectorAll('.friend-entry[aria-expanded="true"]')].map(e=>e.dataset.peerId),
            callbacks:{actions:window.__m879Actions,whispers:window.__m879Whispers,invites:window.__m879Invites,guildActions:window.__m879GuildActions,publicCalls:window.__m879PublicCalls},
            searchValue:c.searchInput.value,apiKeys:Object.keys(c.data||{})};
        }'''

        for width, height in SIZES:
            await page.set_viewport_size({'width': width, 'height': height})
            await page.wait_for_timeout(120)
            # The preceding viewport deliberately changes account identity.
            # The real lifecycle may dispose that controller; create a fresh
            # one instead of reviving a screen that correctly rejected it.
            await page.evaluate("async()=>await __bbqa.outsideUI.navigate('friends',true)")
            await page.wait_for_function("()=>__bbqa.outsideUI.controller?.mode==='friends'&&!!__bbqa.outsideUI.controller.data&&!__bbqa.outsideUI.controller.loading")
            await page.evaluate(install_fixture, status)
            row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(
                has_text='M879 QA Friend').first
            await row.click()
            await page.wait_for_timeout(80)
            friend_menu = await page.evaluate(inspect)
            await page.screenshot(path=str(OUT / f'friend-menu-{width}x{height}.png'), full_page=True)

            # Red source baseline is intentionally observational: capture the
            # pre-native popup and stop before candidate-only controls are used.
            if not EXPECT_NATIVE:
                report['viewports'].append({'size': [width, height], 'friendMenu': friend_menu})
                break

            profile_button = page.get_by_test_id('friends-native-option-profile')
            profile_enabled = bool(await profile_button.count() and await profile_button.is_visible()
                                   and await profile_button.is_enabled())
            profile_navigation = None
            if profile_enabled and width == SIZES[-1][0]:
                await profile_button.click()
                await page.wait_for_function("()=>__bbqa.outsideUI.screen==='profile'&&__bbqa.outsideUI.controller?.profileIdentity==='9810101'", timeout=20_000)
                profile_navigation = await page.evaluate("()=>({screen:__bbqa.outsideUI.screen,identity:__bbqa.outsideUI.controller.profileIdentity,field:__bbqa.outsideUI.controller.fields?.profileIdentity})")
                await page.evaluate("async()=>await __bbqa.outsideUI.navigate('friends')")
                await page.wait_for_function("()=>__bbqa.outsideUI.screen==='friends'&&__bbqa.outsideUI.controller?.data&&!__bbqa.outsideUI.controller.loading", timeout=20_000)
                await page.evaluate(r'''s=>{const c=__bbqa.outsideUI.controller;c.data=structuredClone(s);c.group='friends';c.openGroups=new Set(['mentors','friends','blocked']);c.searchInput.value='';c.renderList();c.native.layout();c.perform=async p=>{const payload={...p,operationId:p.operationId||`qa-operation-${window.__m879Actions.length+1}`};window.__m879Actions.push(structuredClone(payload));const receipt={operationId:payload.operationId,message:'QA captured',rewards:[]};c.showReceipt(receipt);return {success:true,receipt,status:c.data}};}''', status)
                row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(has_text='M879 QA Friend').first
                await row.click()
                await page.wait_for_timeout(40)
                friend_menu = await page.evaluate(inspect)

            # Escape closes the popup and gives focus back to its originating row.
            await page.keyboard.press('Escape')
            await page.wait_for_timeout(50)
            after_escape = await page.evaluate(inspect)

            # Open again, dismiss with a trusted outside pointer-down, and keep a
            # capture of any action callback; none may escape to the backend.
            await row.click()
            await page.wait_for_timeout(40)
            await page.mouse.click(5, 5)
            await page.wait_for_timeout(50)
            after_outside = await page.evaluate(inspect)
            # The baseline generic modal has no outside-dismissal behavior. Clean
            # it up after recording that red result so later checks can continue.
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeOptions?.();c.closeModal()}")

            # Candidate row exposes only source-gated actions. Its add button is
            # invoked through the in-memory adapter capture below.
            candidate_row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(
                has_text='M879 QA Candidate').first
            await candidate_row.click()
            await page.wait_for_timeout(50)
            candidate_menu = await page.evaluate(inspect)
            add = page.get_by_test_id('friends-native-option-btnAddFriend')
            if await add.count() and await add.is_visible() and await add.is_enabled():
                await add.click()
            await page.wait_for_timeout(40)
            add_action = await page.evaluate("()=>window.__m879Actions.slice()")
            await candidate_row.click(force=True)
            invite = page.get_by_test_id('friends-native-option-btnCorpsInvite')
            await page.wait_for_function("()=>window.__m879PublicCalls?.includes(9810103)&&!document.querySelector('[data-testid=\"friends-native-option-btnCorpsInvite\"]')?.disabled", timeout=5_000)
            invite_enabled = bool(await invite.count() and await invite.is_visible() and await invite.is_enabled())
            if invite_enabled:
                await invite.click()
            await page.wait_for_timeout(40)
            guild_action = await page.evaluate("()=>window.__m879GuildActions.slice()")
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeOptions?.();c.closeModal()}")

            occupied_row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(has_text='M879 QA Occupied').first
            await occupied_row.click(force=True)
            occupied_invite = page.get_by_test_id('friends-native-option-btnCorpsInvite')
            await page.wait_for_function("()=>window.__m879PublicCalls?.includes(9810104)", timeout=5_000)
            occupied_disabled = await occupied_invite.is_disabled()
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeOptions?.();c.closeModal()}")

            blocked_row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(
                has_text='M879 QA Blocked').first
            await blocked_row.click(force=True)
            await page.wait_for_timeout(40)
            blocked_menu = await page.evaluate(inspect)
            await page.wait_for_function("()=>window.__m879PublicCalls?.includes(9810102)", timeout=5_000)
            blocked_invite_disabled = await page.get_by_test_id('friends-native-option-btnCorpsInvite').is_disabled()
            await page.mouse.click(5, 5)
            await page.wait_for_timeout(30)
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeOptions?.();c.closeModal()}")

            # Busy and pending states must prevent a second popup from opening.
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeModal();c.busy=true;c.refresh()}")
            await row.click(force=True)
            busy_menu = await page.evaluate(inspect)
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.busy=false;c.pending={action:'qa-readonly'};c.refresh()}")
            await row.click(force=True)
            pending_menu = await page.evaluate(inspect)
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.pending=null;c.refresh()}")

            late_guild_row = page.locator('[data-native-id="treeRelation"] .friend-entry').filter(has_text='M879 QA Late Guild').first
            await late_guild_row.click(force=True)
            stale_initial_disabled = await page.get_by_test_id('friends-native-option-btnCorpsInvite').is_disabled()
            await page.mouse.click(5, 5)
            await page.wait_for_timeout(230)
            stale_after_dismissal = await page.evaluate("()=>({panel:!!document.querySelector('[data-component=\"FriendsOptionFrame\"]'),guildActions:window.__m879GuildActions.length})")

            # Native search filters locally; Enter should invoke the adapter once.
            search = page.get_by_test_id('friends-native-search')
            await search.fill('M879 QA Friend')
            local_filter = await page.evaluate(inspect)
            await search.fill('M879 QA Candidate')
            await search.press('Enter')
            candidate_result = page.get_by_test_id('friends-result-9810103')
            if await candidate_result.count() and await candidate_result.is_visible():
                await candidate_result.click()
            await page.wait_for_timeout(80)
            search_actions = await page.evaluate("()=>window.__m879Actions.slice()")
            await page.evaluate("()=>{const c=__bbqa.outsideUI.controller;c.closeOptions?.();c.closeModal()}")

            # Exact resolver safety: no result, ambiguous result, and another
            # account's status must all leave the action log unchanged.
            invalid_searches = []
            for query in ('M879 QA Missing', 'M879 QA Multiple', 'M879 QA Foreign'):
                before = await page.evaluate('()=>window.__m879Actions.length')
                await search.fill(query)
                await search.press('Enter')
                await page.wait_for_timeout(100)
                result = await page.evaluate("()=>({value:__bbqa.outsideUI.controller.searchInput.value,actions:window.__m879Actions.length,notice:__bbqa.outsideUI.controller.statusLine.textContent})")
                invalid_searches.append({'query': query, 'before': before, **result})

            # The request may resolve after the user edits the search field.
            before_late = await page.evaluate('()=>window.__m879Actions.length')
            await search.fill('M879 QA Late')
            await search.press('Enter')
            await page.wait_for_timeout(40)
            await search.fill('M879 QA Friend')
            await page.wait_for_timeout(350)
            late_field = await page.evaluate("()=>({value:__bbqa.outsideUI.controller.searchInput.value,actions:window.__m879Actions.length})")

            # Account/session change while a search is in flight must not apply
            # the reply to the old screen.
            before_session = await page.evaluate('()=>window.__m879Actions.length')
            await search.fill('M879 QA Session')
            await search.press('Enter')
            await page.wait_for_timeout(40)
            await page.evaluate('()=>{window.__m879AccountId=__bbqa.client.state.accountId;__bbqa.client.state.accountId=Number(window.__m879AccountId)+1}')
            await page.wait_for_timeout(350)
            await page.evaluate('()=>{__bbqa.client.state.accountId=window.__m879AccountId}')
            session_change = await page.evaluate("()=>({value:__bbqa.outsideUI.controller.searchInput.value,actions:window.__m879Actions.length})")
            sample = {'size': [width, height], 'friendMenu': friend_menu,
                      'afterEscape': after_escape, 'afterOutsidePointer': after_outside,
                      'candidateMenu': candidate_menu, 'addAction': add_action,
                      'blockedMenu': blocked_menu, 'guildAction': guild_action,
                      'guildInviteEnabled': invite_enabled,
                      'occupiedGuildInviteDisabled': occupied_disabled,
                      'wrongOwnerGuildInviteDisabled': blocked_invite_disabled,
                      'staleGuildInitialDisabled': stale_initial_disabled,
                      'staleGuildAfterDismissal': stale_after_dismissal,
                      'profileEnabled': profile_enabled, 'profileNavigation': profile_navigation,
                      'busyMenu': busy_menu, 'pendingMenu': pending_menu,
                      'localFilter': local_filter, 'searchActions': search_actions,
                      'invalidSearches': invalid_searches, 'lateField': {'before': before_late, **late_field},
                      'sessionChange': {'before': before_session, **session_change}}
            report['viewports'].append(sample)
            await page.screenshot(path=str(OUT / f'friend-search-{width}x{height}.png'), full_page=True)

        (OUT / 'friends-options.json').write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        await browser.close()

    problems = []
    for sample in report['viewports']:
        menu = sample['friendMenu']
        if not menu['panelPresent']:
            problems.append({'size': sample['size'], 'problem': 'native-option-panel-missing'})
            continue
        if menu['component'] != 'FriendsOptionFrame' or menu['role'] != 'menu':
            problems.append({'size': sample['size'], 'problem': 'component-or-role',
                             'component': menu['component'], 'role': menu['role']})
        if menu['geometry'].get('width') != 180 or menu['geometry'].get('height') != 312:
            problems.append({'size': sample['size'], 'problem': 'runtime-native-geometry',
                             'geometry': menu['geometry']})
        states = {b['id']: b for b in menu['buttons']}
        for ident in ('btnAddFriend', 'btnPrivateChat', 'btnCopyName', 'btnAddBlack',
                      'btnDelete', 'btnWatchBattle'):
            if ident not in states:
                problems.append({'size': sample['size'], 'problem': 'missing-native-button',
                                 'button': ident})
        if not states.get('btnAddMaster', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'unsupported-master-action-enabled'})
        if not states.get('btnWatchBattle', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'unsupported-observe-action-enabled'})
        if not menu.get('role') == 'menu' or menu.get('ariaLabel') != 'M879 QA Friend':
            problems.append({'size': sample['size'], 'problem': 'menu-accessibility-label',
                             'role': menu.get('role'), 'label': menu.get('ariaLabel')})
        if not states.get('btnAddFriend', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'friend-add-enabled-for-existing-friend'})
        if not states.get('btnDelete', {}).get('visible'):
            problems.append({'size': sample['size'], 'problem': 'delete-hidden-for-friend'})
        blocked_states = {b['id']: b for b in sample['blockedMenu']['buttons']}
        if not blocked_states.get('btnAddBlack', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'block-enabled-for-blocked-player'})
        if not blocked_states.get('btnDelete', {}).get('visible'):
            problems.append({'size': sample['size'], 'problem': 'delete-hidden-for-blocked-player'})
        candidate_states = {b['id']: b for b in sample['candidateMenu']['buttons']}
        if candidate_states.get('btnAddFriend', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'add-friend-disabled-for-unrelated-player'})
        if not candidate_states.get('btnDelete', {}).get('disabled'):
            problems.append({'size': sample['size'], 'problem': 'delete-enabled-for-unrelated-player'})
        expected_add = [{'action': 'relation_add_friend', 'targetId': 9810103}]
        normalize = lambda actions: [{'action': a.get('action'), 'targetId': a.get('targetId')} for a in actions]
        if normalize(sample['addAction']) != expected_add:
            problems.append({'size': sample['size'], 'problem': 'candidate-add-adapter-intent',
                             'actual': normalize(sample['addAction']), 'expected': expected_add})
        expected_guild = [['invite', {'name': 'M879 QA Candidate', 'teamId': 7788}]]
        if not sample['guildInviteEnabled'] or sample['guildAction'] != expected_guild:
            problems.append({'size': sample['size'], 'problem': 'guild-invite-source-gate-or-intent',
                             'enabled': sample['guildInviteEnabled'], 'actual': sample['guildAction'],
                             'expected': expected_guild})
        if not sample['occupiedGuildInviteDisabled'] or not sample['wrongOwnerGuildInviteDisabled']:
            problems.append({'size': sample['size'], 'problem': 'guild-invite-unverified-or-occupied-enabled',
                             'occupied': sample['occupiedGuildInviteDisabled'],
                             'wrongOwner': sample['wrongOwnerGuildInviteDisabled']})
        if not sample['staleGuildInitialDisabled'] or sample['staleGuildAfterDismissal']['panel'] or sample['staleGuildAfterDismissal']['guildActions'] != 1:
            problems.append({'size': sample['size'], 'problem': 'dismissed-menu-applied-late-guild-metadata',
                             'initialDisabled': sample['staleGuildInitialDisabled'],
                             'after': sample['staleGuildAfterDismissal']})
        if normalize(sample['searchActions']) != expected_add + expected_add:
            problems.append({'size': sample['size'], 'problem': 'enter-search-add-adapter-intent',
                             'actual': normalize(sample['searchActions']), 'expected': expected_add + expected_add})
        if sample['size'][0] == SIZES[-1][0] and sample['profileNavigation'] != {
                'screen': 'profile', 'identity': '9810101', 'field': '9810101'}:
            problems.append({'size': sample['size'], 'problem': 'public-profile-callback',
                             'actual': sample['profileNavigation']})
        for case in sample['invalidSearches']:
            if case['actions'] != case['before']:
                problems.append({'size': sample['size'], 'problem': 'unsafe-exact-search', 'case': case})
        if sample['lateField']['actions'] != sample['lateField']['before'] or sample['lateField']['value'] != 'M879 QA Friend':
            problems.append({'size': sample['size'], 'problem': 'late-search-clobbered-edit', 'case': sample['lateField']})
        if sample['sessionChange']['actions'] != sample['sessionChange']['before']:
            problems.append({'size': sample['size'], 'problem': 'session-switch-applied-stale-search', 'case': sample['sessionChange']})
        for case in ('afterEscape', 'afterOutsidePointer', 'busyMenu', 'pendingMenu'):
            if sample[case]['panelPresent'] or sample[case]['legacyDialogPresent']:
                problems.append({'size': sample['size'], 'problem': 'popup-not-dismissed-or-busy-guard',
                                 'case': case})
        if sample['afterEscape']['activePeerId'] != '9810101':
            problems.append({'size': sample['size'], 'problem': 'focus-not-restored-to-origin-row',
                             'activePeerId': sample['afterEscape']['activePeerId']})
        if report['errors']:
            problems.append({'size': sample['size'], 'problem': 'page-error', 'errors': report['errors']})
    report['problems'] = problems
    report['passed'] = not problems and not report['blockedWrites']
    (OUT / 'friends-options.json').write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'build': report['build'], 'local_ui': LOCAL_UI,
                      'viewports': len(report['viewports']), 'passed': report['passed'],
                      'problems': problems[:12], 'errors': report['errors'],
                      'blockedWrites': report['blockedWrites'], 'output': str(OUT)},
                     ensure_ascii=False))
    if EXPECT_NATIVE:
        assert report['passed'], problems


if __name__ == '__main__':
    asyncio.run(main())
