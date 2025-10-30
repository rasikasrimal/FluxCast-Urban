# Earth Engine REST API – Colab Quickstart

Copy the cell below into a Google Colab notebook to authenticate with the FluxCast service account and pull a Sentinel-2 thumbnail over Sri Lanka using the Earth Engine REST API.

> ⚠️ Upload a short-lived JSON key for `fluxcast@fluxcast-urban.iam.gserviceaccount.com` to the Colab session (for example `fluxcast-urban-sa.json`). Delete the file once you are finished. In production, prefer Secret Manager or Workload Identity Federation.

```python
# Colab: authenticate to GCP and call Earth Engine REST API
PROJECT = 'fluxcast-urban'  # set to your GCP project id
SERVICE_ACCOUNT = 'fluxcast@fluxcast-urban.iam.gserviceaccount.com'
KEY = 'fluxcast-urban-sa.json'  # upload the key to Colab or use a secret

from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
from pprint import pprint
import json
import urllib.parse

from IPython.display import Image

creds = service_account.Credentials.from_service_account_file(KEY)
scoped = creds.with_scopes(['https://www.googleapis.com/auth/cloud-platform'])
session = AuthorizedSession(scoped)

# List a public folder to verify connectivity
url = 'https://earthengine.googleapis.com/v1alpha/projects/earthengine-public/assets/LANDSAT'
pprint(session.get(url).json())

# Sentinel-2 query over Sri Lanka for a recent month, cloud < 10%
region = {
    "type": "Polygon",
    "coordinates": [[
        [79.35, 5.40], [82.15, 5.40], [82.15, 10.10], [79.35, 10.10], [79.35, 5.40]
    ]]
}
params = {
    "startTime": "2024-08-01T00:00:00.000Z",
    "endTime": "2024-09-01T00:00:00.000Z",
    "region": json.dumps(region),
    "filter": "CLOUDY_PIXEL_PERCENTAGE < 10"
}
name = 'projects/earthengine-public/assets/COPERNICUS/S2'
list_url = f'https://earthengine.googleapis.com/v1alpha/{name}:listImages?{urllib.parse.urlencode(params)}'
images = session.get(list_url).json().get('images', [])
print('Found', len(images), 'images')

if images:
    asset_id = images[0]['id']
    print('Using', asset_id)

    # Fetch an RGB thumbnail
    name = f'projects/earthengine-public/assets/{asset_id}'
    thumb_url = f'https://earthengine.googleapis.com/v1alpha/{name}:getPixels'
    body = {
        'fileFormat': 'PNG',
        'bandIds': ['B4', 'B3', 'B2'],
        'region': region,
        'grid': {'dimensions': {'width': 512, 'height': 512}},
        'visualizationOptions': {'ranges': [{'min': 0, 'max': 3000}]},
    }
    img_bytes = session.post(thumb_url, json=body).content
    display(Image(img_bytes))
```

This snippet can be extended to trigger exports, persist assets, or integrate with downstream analytics pipelines once the authentication plumbing is in place.
