import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:test_playground/main.dart';

void main() {
  Future<void> login(WidgetTester tester, String email, String password) async {
    await tester.enterText(find.byType(TextField).at(0), email);
    await tester.enterText(find.byType(TextField).at(1), password);
    await tester.tap(find.widgetWithText(FilledButton, 'Login'));
    await tester.pumpAndSettle();
  }

  testWidgets('valid login navigates to Home', (tester) async {
    await tester.pumpWidget(const TestPlaygroundApp());

    await login(tester, 'test@test.com', '123456');

    expect(find.text('Welcome, test@test.com'), findsOneWidget);
  });

  testWidgets('invalid login shows error message', (tester) async {
    await tester.pumpWidget(const TestPlaygroundApp());

    await login(tester, 'test@test.com', 'wrong');

    expect(find.text('Invalid credentials'), findsOneWidget);
    expect(find.text('Welcome, test@test.com'), findsNothing);
  });

  testWidgets('counter increments and logout returns to login',
      (tester) async {
    await tester.pumpWidget(const TestPlaygroundApp());

    await login(tester, 'test@test.com', '123456');

    expect(find.text('0'), findsOneWidget);
    for (var i = 0; i < 3; i++) {
      await tester.tap(find.text('+'));
      await tester.pump();
    }
    expect(find.text('3'), findsOneWidget);

    await tester.tap(find.text('Logout'));
    await tester.pumpAndSettle();

    expect(find.text('Login'), findsWidgets);
    expect(find.text('Welcome, test@test.com'), findsNothing);
  });
}
