# TimeTree

Shows your TimeTree shared family calendars (read-only) in the Gladys calendar view, and makes them available to scenes and the assistant.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **TimeTree** and click **Install**.
3. Wait for the container to start.

## Configuration

In the **My calendars** block of the integration page, each user enters the e-mail and password of their TimeTree account and clicks **Enable** (enabling is the consent). Use the e-mail sign-in of TimeTree: accounts created with Google, Apple or LINE need a password set in TimeTree first. The global **Sync interval** setting defaults to 15 minutes (5 minutes minimum). Then choose which calendars to sync and which to share with the household.

## Limits

TimeTree has no public API anymore: the integration uses the web app's private endpoints, which can change without notice. Sync is one-way (TimeTree to Gladys); events from last month to 12 months ahead are synced. Recurring events appear as their first occurrence only. The service is cloud-only, available worldwide. No scene triggers, scene actions or widgets: Gladys offers none for calendar integrations.
