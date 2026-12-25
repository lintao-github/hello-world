import AppKit
import WebKit
import UniformTypeIdentifiers

@MainActor
final class CalendarApp: NSObject, NSApplicationDelegate, WKUIDelegate {
    private var window: NSWindow!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let appMenu = NSMenu()
        menu.addItem(withTitle: "日子里", action: nil, keyEquivalent: "").submenu = appMenu
        appMenu.addItem(withTitle: "关闭窗口", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        appMenu.addItem(withTitle: "退出日子里", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")

        let edit = NSMenu(title: "编辑")
        menu.addItem(withTitle: edit.title, action: nil, keyEquivalent: "").submenu = edit
        for (title, action, key) in [
            ("撤销", "undo:", "z"), ("重做", "redo:", "Z"), ("剪切", "cut:", "x"),
            ("复制", "copy:", "c"), ("粘贴", "paste:", "v"), ("全选", "selectAll:", "a")
        ] {
            edit.addItem(withTitle: title, action: Selector(action), keyEquivalent: key)
        }
        NSApp.mainMenu = menu

        let screen = NSScreen.main!.visibleFrame
        let frame = NSRect(x: 0, y: 0, width: min(1200, screen.width), height: min(880, screen.height - 36))
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "日子里 · 心情日历"
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width: 400, height: 480)
        let view = WKWebView(frame: frame)
        view.uiDelegate = self
        window.contentView = view
        let page = Bundle.main.url(forResource: "index", withExtension: "html")!
        view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor @Sendable ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.image]
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.beginSheetModal(for: window) { result in
            completionHandler(result == .OK ? panel.urls : nil)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor @Sendable (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "取消")
        alert.addButton(withTitle: "删除").hasDestructiveAction = true
        alert.beginSheetModal(for: window) { result in
            completionHandler(result == .alertSecondButtonReturn)
        }
    }
}

let app = NSApplication.shared
let delegate = CalendarApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
