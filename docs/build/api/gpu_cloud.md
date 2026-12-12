---
sidebar_position: 4
description: "GPU Cloud API v3: the model directory and app recipes, GPU offers and prices, renting GPU containers, VMs, and bare metal on demand or as spot, and managing instances, with permissions, retries, and errors."
---

# GPU Cloud API

The GPU Cloud API finds GPU offers, prices them, and rents GPU containers, VMs, and bare metal servers. The same API manages the instances after you rent them. For workload types, spot instances, statuses, and billing, see [GPU Cloud concepts](../gpu_cloud/overview.md).

- Base URL: `https://api.fluence.dev`. Every path on this page starts with `/v3/gpu`.
- OpenAPI document: [api.fluence.dev/v3/gpu/openapi.json](https://api.fluence.dev/v3/gpu/openapi.json)

The GPU endpoints have their own OpenAPI document. Their error body has `code`, `error`, and `details`, which differs from the rest of the [Fluence API](./overview.md). See [Errors](#errors).

## Authentication and permissions

Send an API key in the `X-API-KEY` header, or an access token in `Authorization: Bearer`. See [Authentication](./overview.md#authentication).

| To | Scope |
|---|---|
| List images, models, recipes and volume offers, get quotes, and read your instances and volumes | `gpu:read` |
| Create, change, and delete instances and volumes, and everything that `gpu:read` allows | `gpu:write` |

When you create a key in the Fluence Console, give it **View & manage** access to **GPU containers** or **GPU VMs & bare metal**. See [Settings](../settings.md). These options give `akash:write` and `spheron:write`, the scopes of the [legacy GPU API](#legacy-gpu-api). A key with either scope also works with `/v3/gpu`, for reading and for changes. A key created before your account had GPU access has no GPU scopes. Create a new key.

`GET /v3/gpu/offers` and `GET /v3/gpu/offers/{id}` also work without credentials. Without credentials, the list shows only offers that you can rent now. `GET /v3/gpu/models`, `GET /v3/gpu/models/{slug}`, `GET /v3/gpu/recipes`, and `GET /v3/gpu/recipes/{slug}` are public and read-only: they answer without credentials too, with a 5-second cache. The OpenAPI document needs no credentials either. Every other endpoint returns `401` with `unauthenticated` without credentials.

## Endpoints

### Offers

| Method | Path | What it does |
|---|---|---|
| `GET` | `/v3/gpu/offers` | Lists offers: one placement each, with hardware, price, and availability |
| `GET` | `/v3/gpu/offers/{id}` | Returns one offer |
| `GET` | `/v3/gpu/offer-groups` | Groups offers by GPU configuration, with the lowest price of each group |
| `GET` | `/v3/gpu/offer-facets` | Lists the values you can filter by, such as GPU models and countries, with counts |
| `GET` | `/v3/gpu/offer-picks` | Returns the cheapest offers with at least the GPU memory you need |
| `POST` | `/v3/gpu/instance-quotes` | Shows which offer a request would get and at what price, without renting |

### Instances

| Method | Path | What it does |
|---|---|---|
| `POST` | `/v3/gpu/instances` | Creates an instance |
| `GET` | `/v3/gpu/instances` | Lists your instances |
| `GET` | `/v3/gpu/instances/{id}` | Returns an instance |
| `GET` | `/v3/gpu/instances/by-idempotency-key` | Finds an instance by the `Idempotency-Key` it was created with |
| `PATCH` | `/v3/gpu/instances/{id}` | Renames an instance, changes a running container, or updates `priceRaiseConsent` or `deleteAt` |
| `POST` | `/v3/gpu/instances/{id}/ports` | Replaces the open inbound ports of a running VM or bare metal instance |
| `POST` | `/v3/gpu/instances/{id}/reboot` | Reboots a running instance (`hard`, `soft`, or `container`) |
| `DELETE` | `/v3/gpu/instances/{id}` | Ends an instance |
| `GET` | `/v3/gpu/instances/{id}/logs` | Returns the last lines of the instance output |
| `GET` | `/v3/gpu/instances/{id}/events` | Returns recent provider events of the instance |

### Images and the API document

| Method | Path | What it does |
|---|---|---|
| `GET` | `/v3/gpu/default-images` | Lists predefined container images with their ports, environment variables, and SSH user |
| `GET` | `/v3/gpu/openapi.json` | Returns the OpenAPI document of `/v3/gpu` |

### Models and recipes

| Method | Path | What it does |
|---|---|---|
| `GET` | `/v3/gpu/models` | Lists curated open AI models with VRAM sizing by precision, NVLink recommendations, recommended recipes, and ready `offerQuery` parameters |
| `GET` | `/v3/gpu/models/{slug}` | Returns one curated open AI model by slug |
| `GET` | `/v3/gpu/recipes` | Lists portable app recipes, such as `vllm` and `comfyui`, with startup script templates, ports, parameters, and optional container images |
| `GET` | `/v3/gpu/recipes/{slug}` | Returns one app recipe by slug |

For persistent storage endpoints, see [Volumes](#volumes).

## Find an offer

An offer is one placement that you can rent. It names a region, a GPU model and count, the rest of the machine, a rental type, and a price. Each offer has a `workload`: `container`, `vm`, or `baremetal`.

Choose the call that matches what you know:

- You know how much GPU memory you need: call `GET /v3/gpu/offer-picks` with `workload` and `minVramGib`, the memory of each GPU in GiB. It returns up to 10 of the cheapest offers, 3 by default. Each item has `requirements` that you pass to the quote and to the create request unchanged. If no offer fits, `items` is empty, `rejected` says why the other offers do not fit, and `largestOnSale` gives the largest GPU memory and GPU count on sale.
- You want to compare GPU models: call `GET /v3/gpu/offer-groups`. Each group has its lowest price and `requirements` for the quote. To create from a group, also set `offerId` to the group's `cheapestOfferId`, or set `maxPricePerHour`.
- You want to see every placement: call `GET /v3/gpu/offers`.

`GET /v3/gpu/offers`, `GET /v3/gpu/offer-groups`, and `GET /v3/gpu/offer-facets` take the same filters:

| Filter | What it matches |
|---|---|
| `workload` | `container`, `vm`, or `baremetal` |
| `rentalType` | `on_demand` or `spot`. Without it, only on-demand offers are listed. |
| `gpuVendor`, `gpuModel`, `gpuInterface` | The GPU as offers name it, for example `nvidia`, `h100`, `sxm`. Case does not matter. |
| `gpuVramGib`, `minGpuVramGib` | Memory of each GPU in GiB, exact or at least |
| `gpuCount`, `minGpuCount` | GPUs per machine, exact or at least |
| `minVcpu`, `minMemoryGib`, `minStorageGib` | Machine size, at least |
| `country`, `regionLabel` | Location. `country` is a two-letter ISO code. `regionLabel` is a region label exactly as offers show it in `region.label`. |
| `hostTier` | `dedicated`, `shared`, or `unknown` |
| `cpuArchitecture` | `x86_64`, `arm64`, or `unknown` |
| `maxPricePerHour` | The highest price per instance-hour in USD, as a decimal string, for example `0.50`. Works for both `on_demand` and `spot` offers. |
| `nvlink` | `true` lists only NVLink-connected multi-GPU offers (`topology.nvlink` is `true`). `false` lists only non-NVLink offers. |
| `available` | `false` also lists offers without capacity left. Without credentials, only offers on sale are listed. |
| `q` | Text in the GPU vendor or GPU model, a country code, a country name in English, or a region label |

`GET /v3/gpu/offers` also accepts `takesVolumes=true`, `volumeOfferId`, or `volumeId` to find offers compatible with persistent volumes. Do not combine `volumeOfferId` and `volumeId`. A named volume takes precedence over `takesVolumes`.

To sort, set `sort` to `price`, `vram`, `vcpu`, `memory`, `storage`, or `availability`, and `order` to `asc` or `desc`. Without `sort`, the cheapest offers come first.

Name GPU models exactly as offers name them, for example `rtx4090` or `h100`. `GET /v3/gpu/offer-facets` lists the models on sale. A filter with an unknown model returns an empty list. In a quote or a create request, an unknown model in `requirements.gpu.model` returns `invalid_input`.

```sh
curl "https://api.fluence.dev/v3/gpu/offers?workload=vm&rentalType=spot&minGpuVramGib=80"
```

### Read an offer

Besides the hardware and the price, an offer has these fields:

- `offerKind`: `provider_sku` is an item of a provider catalog, and `host_offer` is one host. `market_profile` is an offer that fixes the hardware profile and the highest price, but not the host. The instance gets its host when you create it.
- `hostTier`: `dedicated`, `shared`, or `unknown`.
- `region`: where the machine runs. `region.country` is a two-letter ISO code, or `null` if the country is not known. `region.label` identifies the place. It is the country code and a number, for example `US-5`, or `LOC-4` when the country is not known. Pass it in the `regionLabel` filter, or in `requirements.region.label`.
- `provider`, `dataCenter`, and `origin`: `provider` is `fluence` for every offer, `dataCenter` is `null`, and `origin` repeats the region.
- `topology`: the GPU links of the machine. `nvlink` is `true` when its GPUs are connected with NVLink.
- `provisioning`: how long the instance usually takes to be ready, in `typicalSeconds`, `upperSeconds`, or both. It can be `null`.
- `availability`: `status` is `available`, `limited`, `sold_out`, or `unknown`. `lastOutOfStockAt` is the last time the provider refused this offer for lack of capacity. Such an offer stays on sale, and the next launch can succeed.
- `capabilities`: what an instance of the offer supports. `logs`, `events`, `update`, and `ports` say whether you can read logs and events, change the container, or replace inbound ports on a running VM or bare metal server. `reboot` is `hard`, `soft`, `container`, or `null`. `portProtocols`, `portRequired`, `environment`, and `privateRegistry` limit container settings. `machinePorts` (`requested`, `all`, or `not_configurable`), `startupScript` (with `startupScriptMaxBytes`), and `disk` (`minGib`, `maxGib`, `stepGib`) describe VM, bare metal, and disk options. See [Create the instance](#create-the-instance).
- `osImages`: the OS images that a VM or bare metal offer accepts, for example `ubuntu-24.04-cuda12.8-docker`.
- `preemption`: only for spot offers. `noticeSeconds` is the warning the provider gives before it takes the machine back, and `0` means no warning. `dataSurvives` says whether the disk survives. `signal` is `explicit` when the provider reports the take-back, and `inferred` when Fluence detects it from the machine stopping.
- `groupKey`: the offer group of the offer, as in `GET /v3/gpu/offer-groups`.

### Offer prices

Every offer has a `price`. Here is the price of an 8 × RTX 4090 VM offer from `GET /v3/gpu/offers`:

```json
{
  "currency": "USD",
  "unit": "instance",
  "perHour": "4.2240",
  "gpuHour": "0.5280",
  "stepSeconds": 60,
  "perStep": "0.0704",
  "minimumPeriodSeconds": 1200,
  "minimumCharge": "1.4080",
  "components": [{ "kind": "gpu", "perHour": "4.2240" }]
}
```

- `perHour` is the full price of the instance per hour in USD. `gpuHour` is the same price per GPU, so you can compare offers with different GPU counts.
- `stepSeconds` is the billing step, and `perStep` is the price of one step.
- `minimumCharge` is the least you pay for an instance that starts running. It covers `minimumPeriodSeconds` of running time.

Amounts are decimal strings. See [Billing model](../gpu_cloud/overview.md#billing-model).

## Choose a model or a recipe

Two read-only endpoint pairs help you size hardware and pick an app setup before you search for an offer. All four answer without credentials.

### Models

`GET /v3/gpu/models` returns the curated directory of open AI models (categories: `llm`, `image`, `video`, and `audio`). Filter the list with `category`, `q` (search across `slug`, `name`, `family`, `repo`, `summary`, and `tags`), or `maxVramGib` (models with at least one variant whose `totalVramGib` is at most this value). To fetch one entry, call `GET /v3/gpu/models/{slug}`. An unknown slug returns `404` with `not_found`.

Each model entry (`ModelView`) contains:

- `slug`, `name`, `family`, `repo` (the upstream Hugging Face `org/model` repository ID), `category`, `parametersB`, `license`, `summary`, and `tags`.
- `gated`: `true` when downloading weights requires accepting upstream terms and passing `HF_TOKEN`.
- `recommendedRecipes`: recipe slugs from `GET /v3/gpu/recipes` suited to deploy the model.
- `variants`: sizing variants (`ModelVariantView`), sorted from smallest VRAM footprint upward. Each variant has `precision` (`bf16`, `fp16`, `fp8`, or `int4`), `totalVramGib`, `minGpuVramGib`, `recommendedGpuCount`, `nvlinkRecommended`, `minStorageGib`, and `offerQuery`.
- `offerQuery` (`ModelOfferQueryView`): ready query parameters for `GET /v3/gpu/offers`: `minGpuVramGib`, `gpuCount`, `minStorageGib`, and `nvlink` (when NVLink is recommended, as on multi-GPU variants such as `llama-3.3-70b-instruct` in `bf16`).

Here is a real response from `GET /v3/gpu/models/qwen2.5-7b-instruct`:

```json
{
  "slug": "qwen2.5-7b-instruct",
  "name": "Qwen 2.5 7B Instruct",
  "family": "Qwen",
  "repo": "Qwen/Qwen2.5-7B-Instruct",
  "category": "llm",
  "parametersB": 7.6,
  "license": "Apache-2.0",
  "gated": false,
  "summary": "Fast multilingual instruction-following LLM that fits comfortably on a single 24 GiB GPU.",
  "tags": ["chat", "multilingual", "tool-calling", "openai-compatible"],
  "recommendedRecipes": ["vllm", "sglang", "open-webui-ollama"],
  "variants": [
    {
      "precision": "int4",
      "totalVramGib": 8,
      "minGpuVramGib": 16,
      "recommendedGpuCount": 1,
      "nvlinkRecommended": false,
      "minStorageGib": 40,
      "offerQuery": {
        "minGpuVramGib": 16,
        "gpuCount": 1,
        "minStorageGib": 40
      }
    },
    {
      "precision": "bf16",
      "totalVramGib": 20,
      "minGpuVramGib": 24,
      "recommendedGpuCount": 1,
      "nvlinkRecommended": false,
      "minStorageGib": 50,
      "offerQuery": {
        "minGpuVramGib": 24,
        "gpuCount": 1,
        "minStorageGib": 50
      }
    }
  ]
}
```

Pass the chosen variant's `offerQuery` fields to `GET /v3/gpu/offers` (and add filters such as `workload` or `rentalType`) to see matching offers and prices. See [Find an offer](#find-an-offer).

```sh
curl "https://api.fluence.dev/v3/gpu/offers?minGpuVramGib=24&gpuCount=1&minStorageGib=50&workload=vm"
```

### Recipes

`GET /v3/gpu/recipes` returns portable app recipes. Filter the list with `workload` (`vm` or `container`) or `q` (search across `slug`, `name`, and `summary`). To fetch one recipe, call `GET /v3/gpu/recipes/{slug}`. An unknown slug returns `404` with `not_found`.

| Slug | App | Workloads | Ports | Default container image |
|---|---|---|---|---|
| `vllm` | vLLM OpenAI Server | `vm`, `container` | `8000/http` | `vllm/vllm-openai:latest` |
| `sglang` | SGLang Inference Server | `vm`, `container` | `30000/http` | `lmsysorg/sglang:latest` |
| `open-webui-ollama` | Open WebUI + Ollama | `vm` | `3000/http` | None |
| `jupyter-pytorch` | JupyterLab PyTorch Workspace | `vm`, `container` | `8888/http` | `pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime` |
| `comfyui` | ComfyUI Studio | `vm` | `8188/http` | None |
| `ai-toolkit` | AI Toolkit (LoRA Trainer) | `vm` | `8675/http` | None |

Each recipe (`RecipeView`) contains:

- `slug`, `name`, `summary`, `workloads` (`vm` and/or `container`), `minVramGib`, and `minStorageGib`.
- `ports` (`RecipePortView`): `port`, `protocol` (`http` or `tcp`), and `label`.
- `parameters` (`RecipeParameterView`): `name`, `envVar`, `description`, `required`, `secret` (`true` for API keys, tokens, and passwords), and `default` (when present).
- `defaultContainerImage`: OCI image reference when the recipe supports `container` workloads, or `null`.
- `startupScriptTemplate`: a portable Ubuntu CUDA bash script for VM or bare-metal `startupScript`.

Here is a real response from `GET /v3/gpu/recipes/jupyter-pytorch` (with `startupScriptTemplate` shortened):

```json
{
  "slug": "jupyter-pytorch",
  "name": "JupyterLab PyTorch Workspace",
  "summary": "Interactive CUDA-ready JupyterLab environment with PyTorch, Transformers and Accelerate.",
  "workloads": ["vm", "container"],
  "minVramGib": 8,
  "minStorageGib": 40,
  "ports": [
    {
      "port": 8888,
      "protocol": "http",
      "label": "JupyterLab"
    }
  ],
  "parameters": [
    {
      "name": "jupyterToken",
      "envVar": "JUPYTER_TOKEN",
      "description": "Access token required to open JupyterLab (loaded via environment, never passed on CLI).",
      "required": true,
      "secret": true
    }
  ],
  "defaultContainerImage": "pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime",
  "startupScriptTemplate": "#!/usr/bin/env bash\nset -euo pipefail\n..."
}
```

How to pass a recipe into `POST /v3/gpu/instances`:

- For a VM (`workload: "vm"`): pick an offer that meets `minVramGib` and `minStorageGib` and has `capabilities.startupScript: true`. Export the recipe's required `parameters` by their `envVar` names at the top of `startupScriptTemplate` and pass the script in `vm.startupScript`. Open each port from `ports` in `vm.ports` with `protocol: "tcp"` (`vm.ports` accepts `tcp` or `udp`).
- For a container (`workload: "container"`, when `defaultContainerImage` is not `null`): set `container.image` to `defaultContainerImage`, pass each entry from `ports` (`port` and `protocol`) in `container.expose`, and pass each entry from `parameters` in `container.environment` using `envVar` as `name` and setting `secret: true` when `parameter.secret` is `true`.

See [Create the instance](#create-the-instance).

## Rent an instance

### Get a quote

Send `POST /v3/gpu/instance-quotes` with the same `requirements` and workload settings that you plan to create. The quote returns:

- `match`: the offer that the create request would select, with its price. `null` if no offer fits.
- `alternatives`: up to 3 other offers that fit.
- `rejected`: why other offers do not fit, for example `price_ceiling`, `out_of_stock`, or `port_required`, with the number of offers for each reason.

The quote also checks the image, the ports, and the environment variables. A quote holds nothing, and prices can change before you create the instance.

### Create the instance

Send `POST /v3/gpu/instances` with an `Idempotency-Key` header. The body has:

- `name`: 1 to 25 characters, lowercase letters, digits, and hyphens.
- `requirements`:
  - `workload`: `container`, `vm`, or `baremetal`.
  - `gpu`: `vendor`, `model`, and `count`, as offers name them.
  - `offerId` to rent one exact offer, or `maxPricePerHour` to let the API choose the cheapest matching offer at or below this price. One of them is required. With `offerId`, the other requirements must still fit the offer.
  - `rentalType`: `on_demand` or `spot`. On-demand is the default.
  - Optional limits, such as `minVcpu`, `minMemoryGib`, `minStorageGib`, `region`, `hostTier`, `cpuArchitecture`, and `nvlink`.
  - `volumes`: existing, ready volume IDs to attach at creation. See [Volumes](#volumes).
- Exactly one of `container`, `vm`, or `baremetal`, matching the workload.
- Optional instance controls:
  - `allowPlacementFallback`: boolean (default `false`, not allowed with `requirements.offerId`). Permits one compatible replacement offer if the first placement fails with a capacity refusal before allocation.
  - `deleteAt`: RFC 3339 timestamp in the future when Fluence deletes the instance automatically (billed as a `DELETE`, minimum charge still applies; ends with `statusDetail: delete_at_reached`). Accepted only where the environment supports it.
  - `priceRaiseConsent`: `{ "maxPricePerHour": "<USD amount>" }` keeps the instance running if the provider raises the price up to that ceiling. Accepted only where the environment supports it.

For a container:

- `image` is required: an image reference, as for `docker pull`. `GET /v3/gpu/default-images` lists predefined images with the ports and environment variables they expect.
- `expose` lists the ports to open, each with `port` and `protocol`: `tcp`, `udp`, or `http`. The offer's `capabilities.portProtocols` lists the protocols it accepts. Where `capabilities.portRequired` is `true`, add at least one port. Container ports stay fixed after creation.
- `environment` holds up to 64 variables, where the offer's `capabilities.environment` is `true`. Other offers refuse every variable except `SSH_PUBKEY`. A name starts with an uppercase letter and has uppercase letters, digits, and underscores. Set `secret: true` to hide a value. The API never returns secret values.
- `startupCommand` replaces the entry point of the image.
- `registryCredentials` with `host`, `username`, and `password` pulls an image from a private registry, where the offer's `capabilities.privateRegistry` is `true`.
- `sshKey` passes a public SSH key to the container in the `SSH_PUBKEY` variable. The predefined images read it. If you also define `SSH_PUBKEY` in `environment`, the API refuses the request.
- `diskGib` sets a custom disk size in GiB within the offer's `capabilities.disk` bounds (`minGib` to `maxGib` by `stepGib`), set at creation only.

For a VM or a bare metal server:

- `osImage` and `sshKey` are required. `osImage` must be one of the offer's `osImages`.
- `ports` optionally lists up to 20 inbound ports besides `22/tcp` (which is always open). Offers with `capabilities.machinePorts: "all"` keep every port open; offers with `"not_configurable"` are not chosen when `ports` is sent.
- `startupScript` optionally provides a shell script starting with `#!` that runs once as root on first boot (write-only, requires `capabilities.startupScript: true`, size up to `startupScriptMaxBytes`).
- `diskGib` optionally sets a custom disk size in GiB where `capabilities.disk` supports it, set at creation only.

```json
{
  "name": "train-1",
  "requirements": {
    "workload": "vm",
    "rentalType": "on_demand",
    "gpu": { "vendor": "nvidia", "model": "rtx4090", "count": 8 },
    "offerId": "<OFFER_ID>"
  },
  "vm": {
    "osImage": "<ONE_OF_THE_OFFER_OS_IMAGES>",
    "sshKey": "ssh-ed25519 AAAA... user@host"
  }
}
```

Your balance must cover the minimum charge of the new instance on top of the amount that your running resources already hold. The quote shows the minimum charge in `match.price.minimumCharge`. If the balance is too low, the API returns `insufficient_balance` with the required and the available amounts.

The API answers `201` with the new instance. A refused request returns an error, for example `insufficient_balance`, `no_offer_matches`, or `fleet_too_large`. See [Errors](#errors).

### Retry a create request

The `Idempotency-Key` is 1 to 128 characters: letters, digits, `.`, `_`, `:`, and `-`.

- The same key with the same body returns the same instance with `200`. It does not create a second one.
- The same key with a different body returns `idempotency_key_reused`.
- While the first request is still running, a repeat returns `request_in_progress` with a `Retry-After` header.
- A refused create stays refused for its key. To try again, for example after a top-up, use a new key.

If the response is lost, send `GET /v3/gpu/instances/by-idempotency-key` with the same `Idempotency-Key` header. It returns the instance if the request created one, and `404` with `not_found` if it did not. Do not put the key in the URL.

### Wait for the instance

Read `GET /v3/gpu/instances/{id}` every few seconds until `status` is `running`, or `isTerminal` is `true`.

- When the instance is `running`, `connection` tells you how to reach it. For a VM or a bare metal server, `connection.sshCommand`, when present, is the ready SSH command. Otherwise use `connection.host`, `connection.port`, and `connection.user`. For a container, `connection.ports` maps each exposed port to an `externalPort` on `connection.host`.
- When the instance is `failed` or `ended`, `statusDetail`, `failure.code`, and `failure.reason` say why.

If the instance provisions longer than the offer's `provisioning.upperSeconds`, read its events.

### Instance fields

An instance has the fields of its request, and these fields:

- `status`: see [Instance statuses](../gpu_cloud/overview.md#instance-statuses).
- `statusDetail`: why the instance is in its status. Some values:
  - `awaiting_bids`: the instance waits for a host.
  - `provider_rate_limited`: the provider limits how often instances are created. The launch continues by itself, and nothing is billed before the instance runs.
  - `out_of_stock`: the provider had no capacity for the offer. Nothing is billed, and another offer can succeed.
  - `user_requested`: you deleted the instance.
  - `preempted`: the provider took a spot instance back. `failure.code` is then `provider_terminated`, and `failure.reason` is `preempted`.
  - `provider_terminated`: the provider ended the instance.
- `isBilling`: `true` while the instance is billed.
- `isTerminal`: `true` for `ended` and `failed`.
- `placement`: the offer that the instance runs on, with its region, hardware, and capabilities.
- `price`: the price fixed when the instance was created.
- `charged`: the amount charged so far in `total`, as of `asOf`.
- `actions`: what you can do with the instance now: `rename`, `delete`, `update`, `reboot`, `logs`, `events`, `ports`, `price_raise_consent`, and `delete_at`.
- `lastAction`: the latest async action (such as `reboot` or a port update) with its `status` (`pending`, `completed`, or `failed`) and `errorKind` when failed.
- `deleteAt` and `priceRaiseConsent`: scheduled automatic deletion time and price-raise consent ceiling, when supported and set.
- `createdVia`: `v3`, or `legacy` for instances created through the [legacy GPU API](#legacy-gpu-api).
- `createdAt`, `activatedAt`, and `endedAt`: when the instance was created, started running, and ended.

## Manage instances

### List instances

`GET /v3/gpu/instances` lists every instance you created, including ended and failed ones. Instances that you created through the [legacy GPU API](#legacy-gpu-api) are in the list too, with `createdVia: "legacy"`. These filters narrow the list:

- `live=true` lists only instances that are not ended or failed. `live=false` lists only ended and failed ones.
- `status` takes one status or several, separated by commas.
- `workload`, `rentalType`, `country`, and `createdVia` match those fields.
- `q` matches text in the instance ID, name, or GPU model.

To sort, set `sort` to `createdAt`, `name`, `status`, `pricePerHour`, or `activatedAt`. The newest instances come first by default.

### Rename an instance or change a container

`PATCH /v3/gpu/instances/{id}` changes:

- `name`, at any time until the instance starts terminating.
- `priceRaiseConsent`, when `actions` includes `price_raise_consent` (pass `null` to remove consent).
- `deleteAt`, when `actions` includes `delete_at` (pass a future RFC 3339 timestamp to schedule automatic deletion, or `null` to remove it).
- For a running container, if the offer supports updates: `container.image`, `container.environment`, `container.startupCommand`, and `container.registryCredentials`. Omitted fields stay as they are. `container.environment` replaces the whole list of variables. To keep a secret value, list its name with `secret: true` and no value.

A container change answers `200` with `status: updating`. The instance returns to `running` when the provider applies the change. The same change sent again while it is applied returns the instance. A different change returns `update_in_progress`.

Container ports (`expose`) stay fixed after creation. On a running VM or bare metal server where `actions` includes `ports` and `capabilities.ports` is `true`, you can replace inbound ports with `POST /v3/gpu/instances/{id}/ports`. Requirements, price, workload kind, disk size, and a VM or bare metal server's OS image, SSH key, and `startupScript` do not change after creation. To change them, create a new instance and delete the old one.

### Replace inbound ports on a VM or bare metal server

`POST /v3/gpu/instances/{id}/ports` replaces the open inbound ports of a running VM or bare metal instance when `actions` includes `ports` and the offer's `capabilities.ports` is `true`.

Send `{ "ports": [...] }` with at most 20 unique port and protocol entries. The list replaces every port opened earlier besides `22/tcp`, which stays open and cannot be closed.

The endpoint returns `202` while the change runs. Repeating the same list while it runs returns the instance without starting a second change. Poll `GET /v3/gpu/instances/{id}` and read `lastAction` for the outcome. Billing and readiness do not change, and a failed change does not stop the instance. If the provider's rules cannot be confirmed, `lastAction.errorKind` is `ports_unconfirmed` after a refusal or `action_timeout` on timeout.

### Reboot an instance

`POST /v3/gpu/instances/{id}/reboot` reboots a running instance when `actions` includes `reboot`. The offer's `capabilities.reboot` shows the reboot kind:

- `hard`: resets power.
- `soft`: requests an OS shutdown (may force reset after a timeout).
- `container`: recreates the container, loses files outside persistent directories, and assigns new external port numbers. Read `GET /v3/gpu/instances/{id}` again before reconnecting.

Billing continues unchanged during a reboot. The endpoint returns `202` while the action runs; repeating the call while the reboot is open returns the instance without triggering a second reboot. Poll `GET /v3/gpu/instances/{id}` and check `lastAction` for the outcome. A failed action does not end the instance or its billing. Do not automatically retry a failed reboot, because an unavailable status check can fail the action even when the provider completed the reboot.

### Read logs and events

`GET /v3/gpu/instances/{id}/logs` and `GET /v3/gpu/instances/{id}/events` work when the instance's `actions` list `logs` or `events`. Otherwise, the API returns `409` with `unsupported_by_provider` or `instance_state_conflict`. Some providers return logs and events while the instance is still provisioning, so you can see why a workload does not start.

Add `tail=N` to get the last `N` lines. The provider can return fewer.

### Delete an instance

`DELETE /v3/gpu/instances/{id}` ends the instance. It answers `202` when it starts closing the instance, and `200` if the instance is already closing or ended, so you can repeat it. Billing stops when you delete the instance: `isBilling` becomes `false` and `endedAt` is set, while `status` can still read `terminating` for a short while. The local disk of the instance and its data are deleted. Persistent volumes remain and continue to be billed.

After you delete an instance, read it until `isTerminal` is `true`. After an instance ends, `charged.total` can read `0` or grow for a few minutes. It is final when it is above `0` and does not change between two reads a minute apart.

## Volumes

A persistent volume stores data separately from an instance. A volume belongs to a datacenter: its `region.country` and `region.label` identify its location. It can attach only to a compatible instance in the same location.

| Method | Path | What it does |
|---|---|---|
| `GET` | `/v3/gpu/volume-offers` | Lists volume offers and compatibility |
| `POST` | `/v3/gpu/volume-quotes` | Estimates the price of an offer and size |
| `POST`, `GET` | `/v3/gpu/volumes` | Creates or lists volumes |
| `GET`, `PATCH`, `DELETE` | `/v3/gpu/volumes/{id}` | Reads, renames, or deletes a volume |
| `GET` | `/v3/gpu/volumes/by-idempotency-key` | Finds a volume by its creation key |
| `POST` | `/v3/gpu/volumes/{id}/attach` | Attaches a volume to a running instance where live attachment is supported |
| `POST` | `/v3/gpu/volumes/{id}/detach` | Detaches a volume from a running instance where live attachment is supported |

1. List volume offers and check `region`, size bounds, `sizeStepGib`, `price`, and `compatibility`. Use `targetOfferId` to check a particular GPU offer.
2. Quote a volume with `offerId` and `sizeGib`. The quote gives `price.perHour`, `perStep`, and `minimumCharge` in USD. The offer's `perGibHour` is the rate per GiB-hour; billing rounds each step, so use the quote for the actual charge.
3. Create the volume with `name`, `offerId`, and `sizeGib`, and an `Idempotency-Key` header. Read the volume until it is `available`. Its size cannot be changed.
4. Find a compatible GPU offer with `GET /v3/gpu/offers` using `volumeId` or `volumeOfferId`. `takesVolumes=true` finds offers that accept a volume. `capabilities.volumes` gives the number of volume slots at creation.
5. To attach at instance creation, include the ready volume in `requirements.volumes` as an array of objects with `volumeId`. Quote and create the instance with the same requirements.

The offer's `compatibility.attach` determines how you can attach:

- `at_creation`: include the volume in `requirements.volumes` when creating an instance.
- `live`: you can also attach a free volume to a compatible running instance with `/attach` and `{"instanceId": "<INSTANCE_ID>"}`. To detach it, unmount the filesystem in the guest first, then call `/detach`. Read the volume until it is `available`.

Check `compatibility.workloads`, `rentalTypes`, and `actions` before attaching. For block storage, read `placement.volumes` for the device path when the provider supplies one. Format a newly created blank volume only once, during its initial setup. Never format a previously used or reattached volume: formatting destroys its data. Mount its existing filesystem directly inside the instance. If you are unsure whether a volume has a filesystem, check it with `blkid` before proceeding.

Volume billing is separate from instance billing. A volume is billed by size until deletion, including while it is available and unattached. Its data survives instance deletion and spot preemption. Delete the volume when you no longer need its data to stop its charges.

## Errors

Every error has a `code`, an `error` message, and a `details` list:

```json
{ "code": "unauthenticated", "error": "Authentication is required.", "details": [] }
```

Write your error handling against `code`. These codes are common:

| Code | Meaning |
|---|---|
| `invalid_input` | A field or query parameter is invalid. A `field` detail names it. |
| `unauthenticated`, `api_key_expired` | The credentials are missing, invalid, or expired |
| `insufficient_scope` | The key lacks `gpu:read` or `gpu:write` |
| `instance_not_found`, `offer_not_found` | No such instance in your account, or no such offer on sale |
| `no_offer_matches` | No offer fits the requirements. `selection` details show how many offers each reason excluded. |
| `insufficient_balance` | Your balance does not cover the minimum charge of this instance. A `balance` detail has `required` and `available` amounts in USD, and the `window` in seconds that the amounts are counted for. |
| `fleet_too_large` | You have reached the limit of live instances on your account |
| `idempotency_key_reused`, `request_in_progress` | See [Retry a create request](#retry-a-create-request) |
| `update_in_progress`, `instance_state_conflict` | The instance is busy or in a status that does not allow the action |
| `unsupported_by_provider` | The provider of this instance does not support the action |
| `rate_limited` | Too many requests. Wait for the number of seconds in `Retry-After`. |
| `creation_disabled`, `provider_unavailable` | Creating instances is turned off for a while, or the provider is unavailable. Retry later. |

The full list is in the `ErrorBody` schema of the OpenAPI document. A code that is not in the list is newer than the document: act on the HTTP status. The same applies to other enumerations, such as `status`, `statusDetail`, and `offerKind`: do not reject a value that you do not know.

Every response has an `X-Request-Id` header. Quote it when you contact support. You can send your own `X-Request-Id`, 1 to 64 letters, digits, and hyphens, and the API returns it.

Lists take `page` and `perPage` (up to 200, 50 by default) and return `items` and `pagination`.

## Legacy GPU API

:::warning
The legacy GPU API (`/gpu`) is deprecated. It keeps working and gets no new features; use `/v3/gpu`. No shutdown date is set.
:::

The earlier GPU API under `https://api.fluence.dev/gpu/...` still works for existing integrations, and its paths and responses do not change. New instances rented through the legacy API are billed the same way as `/v3/gpu` instances: by the billing step and minimum of their offer.

The legacy API needs the scope `akash:write` for containers, or `spheron:write` for VMs and bare metal, on the endpoints below except `GET /gpu/default-images/`. The endpoints under `/gpu/billing/` need valid credentials only. The legacy API has these endpoints for instances:

| Method | Path | What it does |
|---|---|---|
| `GET` | `/gpu/plans/`, `/gpu/plans/vms`, `/gpu/plans/baremetal` | Lists container, VM, and bare metal plans |
| `POST`, `GET` | `/gpu/instances/` | Deploys or lists containers |
| `GET`, `PUT`, `DELETE` | `/gpu/instances/{instance_id}` | Returns, updates, or terminates a container |
| `GET` | `/gpu/instances/{instance_id}/logs`, `/gpu/instances/{instance_id}/events` | Returns the output or the events of a container |
| `POST`, `GET` | `/gpu/instances/vms`, `/gpu/instances/baremetal` | Deploys or lists VMs or bare metal servers |
| `GET`, `PUT`, `DELETE` | `/gpu/instances/vms/{instance_id}`, `/gpu/instances/baremetal/{instance_id}` | Returns, renames, or terminates a VM or a bare metal server |
| `GET` | `/gpu/default-images/` | Lists the predefined container images |

Legacy errors have a `detail` field instead of `code`.
