I am creating a new web application in this folder. 

* this will be a firebase-based application. it will use FB static hosting, auth (google based), real time database, and functions (as needed).
* we will use mantine ui as the component library. brand is tbd but needs to be defined before development begins. a local storybook app with 'brand demonstration' page will be used to verify the brand stays consistent going forward.
* for a tech stack i want to use turborepo with nextjs and storybook apps. there will be a 'core' package which contains mantine, branding, and utility functionality. there will be one or more other packages which are where most of the business logic will go, the nextjs app folder is intended to just be a thin app which manages routing and rendering of components from the business logic packages.
* the docs folder is the source of truth for application definitions - Features/PRDS/system design/user documentation, etc. The documents there will continue to be updated as we go to reflect hte state of the app.
* i want to integrate with garmin personal APIs (https://developer.garmin.com/gc-developer-program/personal/swagger-docs/) to automate tracking events.

i want to start by defining a PRD based on the features defined in the docs/features.json file. the prd will industry standard format and content requirements. next we'll create a system design document then implement.

Update (2026-12-31, D-127): the direction is now single-owner. Miles Still serves one runner, the owner, and the people who follow the owner's race. The coach, admin, invitation and messaging parts are removed (from commit 37ebaf2 onwards).