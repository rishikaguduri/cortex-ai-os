import { motion } from "framer-motion";

function CommandPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 1,
        delay: 0.6,
      }}
      className="relative mt-20 w-full max-w-4xl"
    >

      {/* Glow */}
      <div className="absolute inset-0 bg-cyan-500/10 blur-3xl rounded-3xl"></div>

      {/* Main Panel */}
      <div className="relative border border-slate-800 bg-slate-900/50 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl shadow-cyan-500/10">

        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">

          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
            <div className="w-3 h-3 rounded-full bg-green-400"></div>
          </div>

          <p className="text-slate-500 text-sm">
            Cortex · interface preview
          </p>

        </div>

        {/* Command Area */}
        <div className="p-6 space-y-6">

          {/* Input */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl px-5 py-4 text-slate-500">
            Ask Cortex to retrieve knowledge from your documents…
          </div>

          {/* AI Activity */}
          <div className="grid md:grid-cols-3 gap-5">

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-500 text-sm">
                Neural Search
              </p>

              <h3 className="text-cyan-300 text-2xl font-bold mt-3">
                Active
              </h3>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-500 text-sm">
                Vector Sync
              </p>

              <h3 className="text-green-300 text-2xl font-bold mt-3">
                Ready to index
              </h3>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5">
              <p className="text-slate-500 text-sm">
                Answer Mode
              </p>

              <h3 className="text-purple-300 text-2xl font-bold mt-3">
                Grounded
              </h3>
            </div>

          </div>

          {/* Live Feed */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5">

            <p className="text-slate-400 mb-4">
              Example retrieval workflow
            </p>

            <div className="space-y-3 text-sm">

              <div className="flex justify-between">
                <span className="text-slate-300">
                  Semantic query indexed
                </span>

                <span className="text-cyan-300">
                  Example
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-300">
                  AI retrieval pipeline active
                </span>

                <span className="text-green-300">
                  Example
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-300">
                  Enterprise vectors synchronized
                </span>

                <span className="text-purple-300">
                  Ready to index
                </span>
              </div>

            </div>

          </div>

        </div>

      </div>

    </motion.div>
  );
}

export default CommandPanel;
