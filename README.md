# Stock deep dive

Prices, news and earnings dates come from Finnhub through a scheduled GitHub Action. The API key is stored as a repository secret and never appears in the site.

## Setup, once

1. Create a repository and upload everything here, including the `.github` folder.
2. Settings > Secrets and variables > Actions > New repository secret. Name: `FINNHUB_API_KEY`. Value: your key.
3. Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.
4. Actions > Update prices > Run workflow, to load the first prices.

Never put the key in any file in this repository.
