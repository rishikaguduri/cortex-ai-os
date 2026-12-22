function Footer() {
  return (
    <footer className="relative px-6 py-20 border-t border-slate-800 overflow-hidden">

      {/* Background Glow */}
      <div className="absolute w-96 h-96 bg-cyan-500/5 blur-3xl rounded-full top-0 left-1/2 -translate-x-1/2"></div>

      <div className="relative max-w-7xl mx-auto">

        {/* Top Footer */}
        <div className="flex flex-col md:flex-row justify-between gap-12">

          {/* Branding */}
          <div className="max-w-md">

            <h2 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Cortex AI OS
            </h2>

            <p className="text-slate-400 mt-6 leading-relaxed">
              An AI-native operating system built for semantic intelligence,
              document retrieval and grounded answers.
            </p>

          </div>

          {/* Footer Links */}
          <div className="grid grid-cols-2 gap-12 text-sm">

            <div>
              <h3 className="text-white font-semibold mb-5">
                Product
              </h3>

              <div className="space-y-3 text-slate-400">
                <a className="block hover:text-white transition" href="#features">Features</a>

                <a className="block hover:text-white transition" href="#architecture">Architecture</a>

                <a className="block hover:text-white transition" href="#/workspace">Workspace</a>
              </div>
            </div>

            <div>
              <h3 className="text-white font-semibold mb-5">
                Resources
              </h3>

              <div className="space-y-3 text-slate-400">
                <a className="block hover:text-white transition" href="https://github.com/rishikaguduri/cortex-ai-os#readme">Documentation</a>

                <a className="block hover:text-white transition" href={import.meta.env.MODE === "pages" ? "https://github.com/rishikaguduri/cortex-ai-os#api" : "/docs"}>API Reference</a>

                <a className="block hover:text-white transition" href="https://github.com/rishikaguduri/cortex-ai-os/issues">Issues</a>
              </div>
            </div>

          </div>

        </div>

        {/* Bottom Footer */}
        <div className="mt-16 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between gap-4 text-slate-500 text-sm">

          <p>
            © 2026 Cortex AI OS. All rights reserved.
          </p>

          <p>
            Built with React, Tailwind CSS, and AI-native architecture.
          </p>

        </div>

      </div>

    </footer>
  );
}

export default Footer;
