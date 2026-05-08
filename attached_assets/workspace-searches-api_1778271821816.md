# Workspace Searches API (v1)

This document describes the first version of the Plotmates workspace endpoint for fetching search logs.

## Endpoint

```http
GET /v1/workspace/searches
```

## Authentication

This endpoint requires a dedicated bearer token.

```http
Authorization: Bearer <WORKSPACE_API_TOKEN>
```

## Query parameters

All timestamps use **epoch milliseconds**.

### Supported filters

- `from` — inclusive lower bound on search creation time
- `to` — inclusive upper bound on search creation time
- `email` — case-insensitive substring match on user email
- `address` — case-insensitive substring match on raw / normalized address
- `forceRefresh` — `true` or `false`
- `cacheHit` — `true` or `false`
- `limit` — number of rows to return, default `20`, max `100`
- `offset` — number of rows to skip, default `0`

## Example request

```http
GET /v1/workspace/searches?from=1746655200000&to=1746741599000&email=guillaume&address=hedingen&limit=20&offset=0
Authorization: Bearer <WORKSPACE_API_TOKEN>
```

## Example response

```json
{
  "items": [
    {
      "id": 463,
      "createdAtMs": 1778267851595,
      "userEmail": "plotmatesbot@gmail.com",
      "addressInput": "Frohmoosstrasse 20, Hedingen",
      "normalizedAddress": "Frohmoosstrasse 20, Hedingen",
      "normalizedAddressLower": "frohmoosstrasse 20, hedingen",
      "country": "CH",
      "forceRefresh": false,
      "cacheHit": false,
      "jobId": "9864a05e-ab15-4039-b7bd-96d3a52cc30c"
    }
  ],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "returned": 1
  }
}
```

## Notes

### Sorting

Results are always returned in this order:

- newest first (`created_at DESC`)

### Address filtering

The `address` filter matches against:

- raw address input
- normalized lowercased address, when available

### Current scope / limitation

This v1 endpoint does **not** yet support first-class structured filters for:

- city
- canton
- postal code

Those can be added later once the backing data model is extended.

## Error responses

### Unauthorized

```json
{ "error": "unauthorized" }
```

### Invalid query parameter

Examples:

```json
{ "error": "invalid from" }
```

```json
{ "error": "invalid limit" }
```
