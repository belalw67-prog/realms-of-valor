using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace RealmsOfValorApp
{
    static class Program
    {
        private const string CLOUD_URL = "https://belalw67-prog.github.io/realms-of-valor/play.html";
        private const int LOCAL_PORT = 3456;

        [STAThread]
        static void Main(string[] args)
        {
            string appRoot = AppDomain.CurrentDomain.BaseDirectory;
            Process serverProc = null;
            bool startedOwnServer = false;

            // 1. Ensure local multiplayer + static app server is running if Node.js is available
            if (!IsPortOpen("127.0.0.1", LOCAL_PORT))
            {
                string serverJs = Path.Combine(appRoot, "server.js");
                string nodeExe = FindExecutable("node.exe", @"C:\Program Files\nodejs\node.exe");

                if (File.Exists(serverJs) && nodeExe != null)
                {
                    try
                    {
                        var psi = new ProcessStartInfo
                        {
                            FileName = nodeExe,
                            Arguments = "\"" + serverJs + "\"",
                            WorkingDirectory = appRoot,
                            CreateNoWindow = true,
                            UseShellExecute = false
                        };
                        serverProc = Process.Start(psi);
                        startedOwnServer = true;

                        // Wait up to 3.5 seconds for server port to come online
                        for (int i = 0; i < 35; i++)
                        {
                            if (IsPortOpen("127.0.0.1", LOCAL_PORT)) break;
                            Thread.Sleep(100);
                        }
                    }
                    catch
                    {
                        startedOwnServer = false;
                    }
                }
            }

            string targetUrl = IsPortOpen("127.0.0.1", LOCAL_PORT)
                ? "http://localhost:" + LOCAL_PORT + "/play.html"
                : CLOUD_URL;

            // 2. Launch Chromeless Native Desktop App Window (Edge Chromium / Chrome --app mode)
            string browserExe = FindAppModeBrowser();
            if (browserExe != null)
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "RealmsOfValorDesktop"
                );
                Directory.CreateDirectory(profileDir);

                var appPsi = new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1380,860 --no-first-run --no-default-browser-check",
                        targetUrl,
                        profileDir
                    ),
                    UseShellExecute = false
                };

                try
                {
                    Process uiProc = Process.Start(appPsi);
                    if (uiProc != null && startedOwnServer && serverProc != null)
                    {
                        uiProc.WaitForExit();
                        try
                        {
                            if (!serverProc.HasExited) serverProc.Kill();
                        }
                        catch { }
                    }
                    return;
                }
                catch { }
            }

            // Fallback: open default system browser
            Process.Start(new ProcessStartInfo(targetUrl) { UseShellExecute = true });
        }

        private static bool IsPortOpen(string host, int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect(host, port, null, null);
                    bool ok = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(220));
                    if (!ok) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        private static string FindExecutable(string exeName, string commonPath)
        {
            if (File.Exists(commonPath)) return commonPath;
            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            foreach (string dir in pathEnv.Split(Path.PathSeparator))
            {
                try
                {
                    string candidate = Path.Combine(dir.Trim(), exeName);
                    if (File.Exists(candidate)) return candidate;
                }
                catch { }
            }
            return null;
        }

        private static string FindAppModeBrowser()
        {
            string[] candidates = new string[]
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c)) return c;
            }
            return null;
        }
    }
}
