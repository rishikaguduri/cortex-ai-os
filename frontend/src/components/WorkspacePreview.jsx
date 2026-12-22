function WorkspacePreview() {
  return (
    <div className="px-6 py-32 relative">

      <div className="max-w-6xl mx-auto">

        {/* Heading */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold">
            Workspace preview
          </h2>

          <p className="text-slate-400 mt-6 text-lg max-w-2xl mx-auto">
            Cortex combines semantic retrieval, AI orchestration, and enterprise
            knowledge systems into a unified intelligent environment.
          </p>
        </div>

        {/* Main Workspace Container */}
        <div className="relative border border-slate-800 bg-slate-900/40 backdrop-blur-xl rounded-3xl overflow-hidden shadow-2xl shadow-cyan-500/5">

          {/* Top Bar */}
          <div className="flex items-center gap-2 px-6 py-4 border-b border-slate-800 bg-slate-950/80">

            <div className="w-3 h-3 rounded-full bg-red-400"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
            <div className="w-3 h-3 rounded-full bg-green-400"></div>

            <div className="ml-6 text-slate-500 text-sm">
              Cortex · illustrative preview
            </div>

          </div>

          {/* Workspace Grid */}
          <div className="grid lg:grid-cols-[260px_1fr] min-h-[500px]">

            {/* Sidebar */}
            <div className="border-r border-slate-800 bg-slate-950/40 p-6">

              <h3 className="text-slate-300 text-sm uppercase tracking-widest">
                Knowledge Spaces
              </h3>

              <div className="mt-6 space-y-4">

                <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-4">
                  <p className="text-cyan-300 font-medium">
                    Semantic Retrieval
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                  <p className="text-slate-300">
                    AI Workflows
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                  <p className="text-slate-300">
                    Vector Database
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                  <p className="text-slate-300">
                    Enterprise Docs
                  </p>
                </div>

              </div>

            </div>

            {/* Main Content */}
            <div className="p-5 md:p-8">

              {/* Search Bar */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl px-6 py-4 text-slate-500">
                Search your indexed documents…
              </div>

              {/* Analytics Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">

                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6">
                  <p className="text-slate-500 text-sm">
                    Similarity score (example)
                  </p>

                  <h3 className="text-4xl font-bold mt-4 text-cyan-300">
                    0.86
                  </h3>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6">
                  <p className="text-slate-500 text-sm">
                    Example indexed documents
                  </p>

                  <h3 className="text-4xl font-bold mt-4">
                    3
                  </h3>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6">
                  <p className="text-slate-500 text-sm">
                    Example retrieval time
                  </p>

                  <h3 className="text-4xl font-bold mt-4">
                    24 ms
                  </h3>
                </div>

              </div>

              {/* Activity Panel */}
              <div className="mt-8 bg-slate-950/60 border border-slate-800 rounded-2xl p-6">

                <p className="text-slate-400">
                  Illustrative retrieval activity
                </p>

                <div className="mt-6 space-y-4">

                  <div className="flex justify-between border-b border-slate-800 pb-3">
                    <span className="text-slate-300">
                      Semantic query processed
                    </span>

                    <span className="text-cyan-300">
                      Active
                    </span>
                  </div>

                  <div className="flex justify-between border-b border-slate-800 pb-3">
                    <span className="text-slate-300">
                      Vector indexing completed
                    </span>

                    <span className="text-green-300">
                      Synced
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      Enterprise knowledge updated
                    </span>

                    <span className="text-purple-300">
                      Live
                    </span>
                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default WorkspacePreview;
