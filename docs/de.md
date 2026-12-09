# TimeTree

Zeigt Ihre geteilten TimeTree-Familienkalender (nur lesend) in der Gladys-Kalenderansicht und stellt sie Szenen und dem Assistenten zur Verfügung.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **TimeTree** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Im Block **Meine Kalender** der Integrationsseite gibt jeder Benutzer E-Mail und Passwort seines TimeTree-Kontos ein und klickt auf **Aktivieren** (die Aktivierung gilt als Einwilligung). Verwenden Sie die E-Mail-Anmeldung von TimeTree: Konten, die mit Google, Apple oder LINE erstellt wurden, brauchen zuerst ein in TimeTree festgelegtes Passwort. Die globale Einstellung **Synchronisierungsintervall** beträgt standardmäßig 15 Minuten (mindestens 5 Minuten). Wählen Sie dann, welche Kalender synchronisiert und mit dem Haushalt geteilt werden.

## Einschränkungen

TimeTree hat keine öffentliche API mehr: Die Integration nutzt die privaten Endpunkte der Web-App, die sich ohne Vorankündigung ändern können. Die Synchronisierung läuft nur in eine Richtung (TimeTree zu Gladys) und umfasst den letzten Monat bis 12 Monate voraus. Wiederkehrende Termine erscheinen nur mit ihrem ersten Auftreten. Der Dienst ist reine Cloud und weltweit verfügbar. Keine Szenen-Auslöser, Szenen-Aktionen oder Widgets: Gladys bietet diese für Kalender-Integrationen nicht an.
