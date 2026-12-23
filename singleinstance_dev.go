//go:build dev

package main

import (
	"github.com/wailsapp/wails/v3/pkg/application"
)

// A dev build (`go run -tags dev .`, docs/distribution.md) takes no lock.
//
// Without the split, a packaged Kommands left running would silently swallow
// every dev launch: the second instance exits and raises the first, and the
// dev loop looks broken with no error anywhere. The same trade Konnekt
// documents in its singleinstance_dev.go.
func singleInstanceOptions(_ *App) *application.SingleInstanceOptions {
	return nil
}
