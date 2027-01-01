# Cloudflare Deployment

Production URL:
https://hepatitis.joelakoun.workers.dev/

## Architecture

- React and Vite static assets
- Lightweight JavaScript Cloudflare Worker
- Original Python and Scikit-learn reference environment
- Verified educational scenario responses
- Live score reconstruction and gradient descent

Training, preprocessing and feature-engineering demonstrations
replay verified Python results in the public deployment.

The original model remains private. Clinical use is not allowed.

## Requirements

- Node.js 22
- UV and Python 3.14
- Authorized model-bundle.json and image-bundle.json
- Authenticated Cloudflare Wrangler session

## Build

Set RELEASE_SECRET_DIR to the private directory containing
the two authorized release bundles.

Then run:

    uv run --no-project --python 3.14 \
      --with-requirements requirements.txt \
      python scripts/build_cloudflare.py

## Validate

    npx --yes wrangler@4.177.0 deploy --dry-run
    npx --yes wrangler@4.177.0 dev --local

Validate the frontend, educational API and public access boundary
before deploying.

## Deploy

    npx --yes wrangler@4.177.0 login
    npx --yes wrangler@4.177.0 deploy

## Security

Never commit the private release bundles, model artifacts,
reference exports, credentials or local Wrangler resources.

The public deployment is an educational demonstration,
not a clinical prediction service.

A fresh GitHub clone requires the authorized private release
bundles before it can build and deploy.
