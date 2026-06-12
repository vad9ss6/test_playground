# Bundle id различается между платформами (iOS не допускает "_")
ANDROID_APP_ID := com.example.test_playground
IOS_APP_ID     := com.example.testPlayground
WEB_PORT       := 8080
MAESTRO_DIR    := maestro

.PHONY: run-web test-web test-android test-ios test-all install-web

## --- Web (Playwright) ---

run-web:
	flutter run -d web-server --web-port $(WEB_PORT)

install-web:
	cd e2e-web && npm install && npx playwright install chromium

test-web:
	cd e2e-web && npx playwright test

## --- Android (Maestro) ---

test-android:
	flutter build apk --debug
	adb install -r build/app/outputs/flutter-apk/app-debug.apk
	maestro test -e APP_ID=$(ANDROID_APP_ID) $(MAESTRO_DIR)/

## --- iOS (Maestro) ---

test-ios:
	flutter build ios --debug --simulator
	xcrun simctl install booted build/ios/iphonesimulator/Runner.app
	maestro test -e APP_ID=$(IOS_APP_ID) $(MAESTRO_DIR)/

## --- All ---

test-all: test-web test-android test-ios
