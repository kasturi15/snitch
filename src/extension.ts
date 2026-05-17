import * as vscode from 'vscode';
import { exec } from 'child_process';

const ROASTS = [
    'Caught you!',
    'You had one job.',
    'Classic.',
    'Still broken?',
    'Error. Again.',
    'Not your best work.',
    'The compiler disagrees.',
    'Bold choice.',
    'Interesting approach.',
    'Have you tried turning it off and on again?',
];

// Tracks URIs that were just saved and are awaiting a diagnostics update.
const pendingSaves = new Set<string>();
let isSpeaking = false;

export function activate(context: vscode.ExtensionContext): void {
    const onSave = vscode.workspace.onDidSaveTextDocument((document) => {
        const key = document.uri.toString();
        if (pendingSaves.has(key)) {
            return;
        }

        pendingSaves.add(key);

        // Fallback: if onDidChangeDiagnostics never fires (no change), check after 3 s.
        setTimeout(() => {
            if (pendingSaves.delete(key)) {
                checkAndSpeak(document.uri);
            }
        }, 3000);
    });

    // Preferred path: react as soon as the language server updates diagnostics.
    const onDiagChange = vscode.languages.onDidChangeDiagnostics((event) => {
        for (const uri of event.uris) {
            const key = uri.toString();
            if (pendingSaves.delete(key)) {
                checkAndSpeak(uri);
            }
        }
    });

    context.subscriptions.push(onSave, onDiagChange);
}

function pickMessage(
    source: string,
    severity: vscode.DiagnosticSeverity,
    sourceMessages: Record<string, string>,
    fallback: string,
    roastMode: boolean
): string {
    if (sourceMessages[source]?.trim()) {
        return sourceMessages[source].trim();
    }
    const severityKey = severity === vscode.DiagnosticSeverity.Error ? 'error' : 'warning';
    if (sourceMessages[severityKey]?.trim()) {
        return sourceMessages[severityKey].trim();
    }
    if (fallback.trim()) {
        return fallback.trim();
    }
    if (roastMode) {
        return ROASTS[Math.floor(Math.random() * ROASTS.length)];
    }
    return 'Caught you!';
}

function checkAndSpeak(uri: vscode.Uri): void {
    const diagnostics = vscode.languages.getDiagnostics(uri);
    const relevant = diagnostics.filter(
        (d) =>
            d.severity === vscode.DiagnosticSeverity.Error ||
            d.severity === vscode.DiagnosticSeverity.Warning
    );

    if (relevant.length === 0 || isSpeaking) {
        return;
    }

    const cfg = vscode.workspace.getConfiguration('snitch');
    const fallbackMessage: string = cfg.get('message', '');
    const roastMode: boolean = cfg.get('roastMode', true);
    const repeatMode: string = cfg.get('repeatMode', 'scaled');
    const sourceMessages: Record<string, string> = cfg.get('messages', {});

    // Group diagnostics by source, preserving worst severity per source.
    const groups = new Map<string, { severity: vscode.DiagnosticSeverity; count: number }>();
    for (const d of relevant) {
        const key = d.source ?? 'unknown';
        const existing = groups.get(key);
        if (!existing) {
            groups.set(key, { severity: d.severity, count: 1 });
        } else {
            // Error (0) < Warning (1) numerically, so lower = worse.
            if (d.severity < existing.severity) {
                existing.severity = d.severity;
            }
            existing.count++;
        }
    }

    // Build one message segment per unique source, deduplicating identical messages.
    const seenMessages = new Set<string>();
    const parts: string[] = [];
    for (const [source, { severity, count }] of groups) {
        const msg = pickMessage(source, severity, sourceMessages, fallbackMessage, roastMode);
        if (seenMessages.has(msg)) {
            continue;
        }
        seenMessages.add(msg);
        const repeats = repeatMode === 'scaled' ? Math.min(count, 5) : 1;
        parts.push(Array(repeats).fill(msg).join('. '));
    }

    const fullText = repeatMode === 'once' ? (parts[0] ?? '') : parts.join('. ');
    isSpeaking = true;
    speak(fullText, () => {
        isSpeaking = false;
    });
}

function speak(text: string, onDone: () => void): void {
    let command: string;

    if (process.platform === 'win32') {
        const safe = text.replace(/'/g, "''");
        command = `powershell -NoProfile -NonInteractive -Command "Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Speak('${safe}')"`;
    } else if (process.platform === 'darwin') {
        const safe = text.replace(/"/g, '\\"');
        command = `say "${safe}"`;
    } else {
        const safe = text.replace(/"/g, '\\"');
        command = `espeak "${safe}" 2>/dev/null || true`;
    }

    exec(command, () => onDone());
}

export function deactivate(): void {}
