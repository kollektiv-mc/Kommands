package main

import (
	"log/slog"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v3/pkg/application"

	"kommands/shell/marker"
	"kommands/shell/paths"
)

// App is the Wails-facing application object. It deliberately binds no methods
// to the frontend: the JS↔Go surface is the HTTP API in shell/api, mounted as
// asset-server middleware, because bindings exist only inside the webview and
// would fork the window surface from the browser surface at the first call.
type App struct {
	window  *application.WebviewWindow
	started atomic.Bool
	dataDir string
}

func NewApp(dataDir string) *App {
	return &App{dataDir: dataDir}
}

// startup runs once the runtime is ready. The install marker is written here
// rather than in main so it happens on every successful launch: Ensure is a
// no-op write when nothing changed, and an upgraded binary's first launch is
// exactly when the version field has to move.
func (a *App) startup() {
	a.started.Store(true)
	if err := marker.Ensure(paths.MarkerPath(a.dataDir), Version, time.Now); err != nil {
		// Non-fatal: the marker is a beacon for Konnekt, not app state, and a
		// read-only data dir still deserves a working generator.
		slog.Warn("install marker", "error", err)
	}
}

// onSecondInstanceLaunch runs in the *first* instance when a second launch is
// refused by the single-instance lock. Raise and focus, which is the whole of
// the expected behaviour today.
//
// Takes the whole SecondInstanceData so that kommands:// handling (#43's
// inbound direction) is one added call here rather than a lifecycle change:
// the OS launches a second instance with the URL in argv and the lock forwards
// it as Args. Logged and dropped until that lands, so the path is visible
// before it exists — the same shape Konnekt chose for its side.
func (a *App) onSecondInstanceLaunch(data application.SecondInstanceData) {
	if !a.started.Load() {
		// The lock is held from application.New, before startup finishes. A
		// launch in that window has no window to raise yet.
		slog.Warn("second instance before startup", "args", len(data.Args))
		return
	}
	slog.Info("second instance", "args", data.Args, "cwd", data.WorkingDir)
	a.window.UnMinimise()
	a.window.Show()
	a.window.Focus()
}

// singleInstanceID names the lock the running instance holds.
//
// Deliberately chosen rather than generated, because it is a public name on
// every platform: a D-Bus name on Linux, a named mutex on Windows, a
// distributed-notification name on macOS. Changing this string strands an
// already-running older build, which would no longer recognise the new one as
// a second instance — it is stable, not cosmetic. Mirrors Konnekt's
// "com.kollektiv.konnekt".
//
// shortcut: Wails v3 builds its Linux bus name as "<id>.SingleInstance", where
// v2 built "org.wails_app_<id with '.'/'-' as '_'>.SingleInstance", so the
// first v3 build does not see a v2 build still running. Accepted for one
// upgrade; revisit if the lock name changes again.
//
// Also the GTK application id (main.go), which must hold in every build, dev
// included, so it lives here rather than beside the !dev lock.
const singleInstanceID = "com.kollektiv.kommands"
