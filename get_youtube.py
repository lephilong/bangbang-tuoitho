import urllib.request
import re

url = "https://www.youtube.com/results?search_query=nhac+nen+doi+hinh+bang+bang+zing+me"
try:
    html = urllib.request.urlopen(url).read().decode("utf-8")
    m = re.search(r'"videoId":"([a-zA-Z0-9_-]{11})"', html)
    if m:
        print(m.group(1))
    else:
        print("Not found")
except Exception as e:
    print(e)
