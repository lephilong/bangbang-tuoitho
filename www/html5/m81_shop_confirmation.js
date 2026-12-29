import {renderNativeCosmeticPurchaseConfirmation} from './m872_cosmetic_shop_ui.js';

/* The original Dark ItemBuyAskFrame is the active confirm surface for these
 * C250 cosmetic purchases. The purchaseCosmetic metaAction remains the same. */
export function renderNativeShopConfirmation(ui,value){
  return renderNativeCosmeticPurchaseConfirmation(ui,value);
}
