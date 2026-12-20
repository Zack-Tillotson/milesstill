# Garmin Personal API: contract for Miles Still

`personal-api.openapi.json` is the OpenAPI 3.0 contract that the Miles Still Garmin integration (FEAT-005) is built against. Treat it as the contract. Change it only when Garmin changes its API, or when we change which endpoints we use.

## Source

| | |
| --- | --- |
| Endpoint and schema definitions | Garmin Connect Personal API 1.0.0 (OAS 3.0.1), from the Swagger documentation at https://developer.garmin.com/gc-developer-program/personal/swagger-docs/ . Retrieved 2026-12-20. |
| Token endpoint and FAQ constraints | Garmin Connect Developer Program, Personal API FAQ (the page titled "Program FAQ | Garmin Connect Developer Program" on developer.garmin.com). Retrieved 2026-12-20. The token endpoint is not in Garmin's Swagger file. |
| Scope | The 4 endpoints and 29 schemas that Miles Still uses. Everything else in Garmin's spec is left out. |

Definitions are copied unchanged from Garmin's spec, except for the `info` block and the security schemes, which are added. The token endpoint and its `x-source` field are our additions.

Garmin's documentation, and the Personal API itself, are subject to Garmin's Terms of Use. This file is a reference copy for working against the API. It is not a license to redistribute Garmin's material beyond this repository.

## Constraints from Garmin's FAQ

These limit how the integration can be used. They come from Garmin's FAQ, not from the Swagger spec.

- **Personal, non-commercial use only.** The Personal API "is not intended for commercial applications serving multiple end users", and Garmin's Terms of Use prohibit commercial use of it. Miles Still is permitted only as the owner's personal app. Any other use, including other users connecting Garmin, needs a review (PRD OQ-19).
- **Access token.** Valid for 24 hours or until the key expires, whichever is first. There are no refresh tokens. To renew, call the token endpoint again with the key.
- **Personal API key.** Created in Garmin Connect. Expires after 30, 90, 180 days, or one year. Shown only once. Deleting it revokes it and every token issued from it.
- **Rate limits.** Exist, may change, and are not published. Clients must handle rate-limit responses and adjust their request rate.
- **Coverage.** Garmin may omit some attributes and activities from responses, and attributes may change.

## Endpoints used

| Method | Path | Used for |
| --- | --- | --- |
| POST | `/personalapitoken-service/personal-api/personal-api-key/token` | Exchange the Personal API key for an access token. |
| GET | `/activitylist-service/activities/search/activities` | Find completed activities by date range (incremental sync, FR-015). |
| GET | `/activity-service/activity/{activityId}` | Activity detail if the summary is not enough. |
| GET | `/activity-service/activity/activityTypes/simple` | Map Garmin activity types to the plan's sports (FR-016). |
| GET | `/download-service/files/activity/{activityId}` | Original activity file, ZIP (optional, for detail not in the summary). |

## Notes for implementation

- Activity search returns, among other fields, `distance`, `duration`, `averageHR`, `maxHR`, `aerobicTrainingEffect`, `trainingStressScore`, `intensityFactor`, `moderateIntensityMinutes`, `vigorousIntensityMinutes`, and `hrTimeInZone_1` to `hrTimeInZone_5`. The FR-015 intensity field needs choosing from these, and that choice should be recorded in the DLD.
- The token is a JWT. Read its `exp` claim for the expiry.
- Garmin's Python client (`garmin/connect-personal-api-python`, Apache 2.0) also documents the token flow. It was used only as a cross-check and is not a dependency.
- Keep the Personal API key and tokens out of logs, client code, and version control (PRD RISK-007).

## Updating

1. Compare against the current Swagger spec and FAQ, and note the retrieval date here.
2. Change the contract and this README together.
3. Record the change in the change log below and in the HLD if the endpoints used change.

## Change log

| Date | Change |
| --- | --- |
| 2026-12-20 | Initial contract: 4 endpoints, 29 schemas, token endpoint from the FAQ. |
