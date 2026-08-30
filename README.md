# LinkedIn Experience Calculator

Calculates total cumulative work experience and career start date for any LinkedIn profile, with overlapping-role deduplication.

## Features
- **Automated Detection**: Automatically detects and scrapes work experience from LinkedIn profiles.
- **SPA Navigation**: Seamlessly handles LinkedIn's Single Page Application navigation without requiring page reloads.
- **Interval Merging**: Accurately calculates total experience by merging overlapping roles to prevent double-counting.
- **Clean UI**: Injects a clean, non-intrusive UI element into the profile page to display the calculated metrics.

## Installation
1. Clone this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable "Developer mode" in the top right corner.
4. Click "Load unpacked" and select the extension directory.

## Architecture
- **src/utils/dateParser.js**: Parses date strings from LinkedIn into usable time representations.
- **src/utils/intervalEngine.js**: Core logic for calculating the total duration by merging overlapping time intervals.
- **src/modules/domScraper.js**: Extracts relevant experience data (dates) from the LinkedIn DOM.
- **src/modules/uiRenderer.js**: Handles creating and updating the UI element that displays the calculated experience.
- **src/modules/observer.js**: Monitors DOM changes to re-calculate experience when the user navigates within the SPA or expands experience sections.
- **src/content.js**: The main entry point that orchestrates the above modules.

## How Interval Merging Works
To prevent overlapping roles (e.g., holding two jobs simultaneously) from artificially inflating total experience, the `intervalEngine` maps all roles to time intervals (start date to end date). It then sorts and merges overlapping intervals into continuous blocks of time. The total experience is the sum of the durations of these distinct, merged blocks.

## Permissions
- `activeTab`: Required to inject content scripts into the active LinkedIn profile page to read the work experience and inject the UI element.
