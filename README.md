# Unidos FC

### Football Team Management & Performance Platform

Unidos FC is a mobile application designed to simplify the management of amateur football teams.

The platform brings together player management, match records, performance rankings, financial tracking and team engagement features in a single application.

It aims to improve team organisation, provide transparency in financial operations and encourage player participation through performance tracking and gamification.

## Application Screenshots

<p align="center">
  <img src="./frontend/assets/images/Screenshot_20250829_182358_Expo Go.jpg" width="30%" alt="Unidos FC - Main Dashboard" />
  <img src="./frontend/assets/images/Screenshot_20250829_182430_Expo Go.jpg" width="30%" alt="Unidos FC - Player Ranking" />
  <img src="./frontend/assets/images/Screenshot_20250829_182508_Expo Go.jpg" width="30%" alt="Unidos FC - Financial Management" />
</p>

<p align="center">
  <em>Authentication · Main Dashboard · Matches</em>
</p>

## Application Overview

Unidos FC provides a centralised experience for managing the operational and sporting activities of a football team.

### Key Features

- Player registration and profile management.
- Match records and match reports.
- Player performance rankings.
- Financial transaction management.
- Monthly membership fee tracking.
- Player suspensions and disciplinary records.
- Trophy and achievement management.
- Interactive quizzes.
- Sponsor management.
- Configurable team settings.

## Features in Detail

### Player Management

- Register and manage player profiles.
- Store player information and profile photos.
- Track player participation and performance.
- Manage player records and statistics.

### Match Management

- Record football matches and results.
- Manage team lineups and substitutes.
- Track goals and own goals.
- Record yellow, red and blue cards.
- Identify the Man of the Match.
- Store match observations and information.

### Performance Ranking

The application calculates player rankings using configurable scoring rules.

Ranking criteria include:

- Match attendance.
- Match victories and draws.
- Goals scored.
- Man of the Match awards.
- Monthly membership payments.
- Quiz performance.
- Disciplinary penalties.

Ranking points can be configured through the application settings.

### Financial Management

- Track monthly membership payments.
- Manage financial transactions.
- Monitor payment records.
- Configure monthly membership fees.
- Track financial information associated with players.

### Trophies & Achievements

- Create and manage trophies.
- Assign trophies to players.
- Track player achievements and trophy quantities.

### Player Engagement

- Weekly birthday highlights.
- Interactive quizzes.
- Player rankings and achievements.
- Team information and sponsor displays.

### Administration & Settings

- Manage team settings.
- Configure ranking point values.
- Configure disciplinary card values.
- Manage sponsor images and sponsorship categories.

## Technology Stack

The mobile application is built using React Native and Expo.

| Category | Technology |
|---|---|
| Mobile Framework | React Native |
| Development Platform | Expo |
| Language | TypeScript |
| Navigation | Expo Router |
| Local Storage | AsyncStorage |
| HTTP Communication | Fetch API |
| Date Management | date-fns |
| Icons | Expo Vector Icons |
| Animations | React Native Reanimated |
| Image Processing | Expo Image Manipulator |
| Image Selection | Expo Image Picker |
| Document Generation | Expo Print |
| File Sharing | Expo Sharing |
| Testing | Jest / jest-expo |

## Application Architecture

The application follows a component-based architecture with centralised state management through React Context.

### Main Architectural Components

| Component | Responsibility |
|---|---|
| Screens | Application screens and navigation |
| Components | Reusable UI components |
| Context | Global application state |
| Services | Authentication and API communication |
| Utils | Business calculations and helper functions |
| Types | TypeScript interfaces and data structures |
| Constants | Shared application configuration |

### State Management

The application uses React Context API to manage shared application data.

The central `AppContext` manages:

- Authenticated user information.
- Player records.
- Match information.
- Financial transactions.
- Monthly payments.
- Suspensions.
- Rankings.
- Trophies and player achievements.
- Application settings.
- Sponsor information.

This approach allows different screens and components to access shared data through a centralised state provider.

## API Integration

The mobile application communicates with a separate backend through REST API endpoints.

API communication is centralised in the `ApiClient` utility.

### API Client Features

- Centralised HTTP request handling.
- Bearer token authentication.
- JSON request and response handling.
- Request ID generation.
- Idempotency key support.
- Automatic retry handling for selected network errors.
- HTTP error handling.
- Session expiration detection.

### API Environments

The application supports local and production API environments.

The environment can be configured using:

```env
EXPO_PUBLIC_API_ENV=local
EXPO_PUBLIC_API_BASE_URL_LOCAL=http://localhost:3000
EXPO_PUBLIC_API_BASE_URL_PRODUCTION=https://your-production-api-url
```

The application currently uses the following default API addresses:

| Environment | Base URL |
|---|---|
| Local | `http://localhost:3000` |
| Production | `https://unidos-api-production-2d26.up.railway.app` |

For Android emulators and physical devices, configure the local API URL according to your development environment.

## Authentication

The application implements authentication using CPF and password credentials.

### Authentication Features

- User login.
- Session persistence.
- Secure API token handling.
- Logout functionality.
- Password changes.
- Password recovery.
- Administrative password management.

### Session Management

Authentication tokens and user session information are persisted using AsyncStorage.

The API client automatically includes the authentication token in protected requests.

When an unauthorised response is received, the application handles session expiration and prompts the user to log in again.

### Password Recovery

The password recovery process includes:

1. Identity verification using CPF and phone number.
2. Verification code validation.
3. Reset token generation.
4. Password reset.

## Performance & Data Management

The application includes several mechanisms to improve data handling and user experience.

- Parallel API requests using `Promise.all`.
- Local caching of sponsor information.
- Data transformation between API responses and application models.
- Centralised state updates.
- Pull-to-refresh functionality.
- Loading skeletons.
- Automatic retry handling for selected API failures.

Player rankings are calculated locally using match data, payment records, trophies, suspensions, quiz results and configurable scoring rules.

## Getting Started

### Prerequisites

Make sure you have the following tools installed:

- Node.js
- npm
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development on macOS)

### 1. Clone the Repository

```bash
git clone https://github.com/heullersuarez/unidos.git

cd unidos/frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure the API Environment

Configure the environment variables required by the application.

For local development:

```env
EXPO_PUBLIC_API_ENV=local
EXPO_PUBLIC_API_BASE_URL_LOCAL=http://localhost:3000
```

For production:

```env
EXPO_PUBLIC_API_ENV=production
```

Make sure the backend API is accessible before running the application.

### 4. Start the Development Server

```bash
npm start
```

### 5. Run on Android

```bash
npm run android
```

### 6. Run on iOS

```bash
npm run ios
```

### 7. Run on Web

```bash
npm run web
```

## Testing

The project uses Jest with the jest-expo preset.

Run the test suite using:

```bash
npm test
```

## Project Configuration

The application uses Expo configuration through `app.json`.

Important configuration details include:

- Expo Router navigation.
- Typed routes.
- Portrait orientation.
- Android application identifier.
- Custom application scheme.
- Android adaptive icon.
- Application splash screen.

### Application Identifiers

| Property | Value |
|---|---|
| Expo App Name | UFCA |
| Expo Slug | unidos-main |
| Android Package | `com.heuller.unidosapp` |
| URL Scheme | `unidosapp` |
| Expo SDK | 53 |

## Future Improvements

Potential improvements for future development:

- Expanded automated test coverage.
- Improved offline capabilities.
- Push notifications.
- Advanced player performance analytics.
- Enhanced financial reporting.
- CI/CD automation.
- Improved application monitoring.
- Expanded accessibility support.

## About the Project

Unidos FC was developed to address practical challenges in amateur football team management.

The project combines sports management, financial organisation and player engagement features into a unified mobile experience.

It demonstrates practical experience with React Native, TypeScript, Expo, REST API integration, state management, data transformation and mobile application architecture.

## Related Repositories

- **Backend API:** [Unidos API](https://github.com/heullersuarez/unidos-api) — REST API responsible for the backend services, business logic and data management used by the Unidos FC mobile application.

## Author

**Heuller Soares**

Full Stack Developer

- GitHub: [github.com/heullersuarez](https://github.com/heullersuarez)
- LinkedIn: [linkedin.com/in/heuller-soares](https://www.linkedin.com/in/heuller-soares/)
