//go:build !dev

package main

import (
	"github.com/wailsapp/wails/v3/pkg/application"
)

// singleInstanceLock stops a second Kommands launching against the same data
// directory. Everything under shell/store assumes one writer per file; the
// store's own mutex covers the two surfaces of one process, and this lock is
// what extends that to processes. Without it, two instances mean last-write-
// wins over store.json — and over the shared file Konnekt links against.
//
// The dev build gets no lock at all — see singleinstance_dev.go.
func singleInstanceOptions(app *App) *application.SingleInstanceOptions {
	return &application.SingleInstanceOptions{
		UniqueID:               singleInstanceID,
		OnSecondInstanceLaunch: app.onSecondInstanceLaunch,
	}
}
