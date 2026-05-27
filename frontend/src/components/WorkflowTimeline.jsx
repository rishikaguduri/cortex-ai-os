import { motion } from "framer-motion";

function WorkflowTimeline() {
  const steps = [
    {
      title: "Data Ingestion",
      description:
        "Enterprise documents, APIs, and collaborative knowledge streams are continuously synchronized into Cortex.",
    },
    {
      title: "Semantic Processing",
      description:
        "AI models analyze relationships, context, metadata, and semantic meaning across the entire knowledge graph.",
    },
    {
      title: "Vector Indexing",
      description:
        "Documents are transformed into high-dimensional embeddings for intelligent retrieval and contextual search.",
    },
    {
      title: "AI Retrieval",
      description:
        "Cortex dynamically retrieves highly relevant knowledge using neural semantic understanding.",
    },
    {
      title: "Enterprise Intelligence",
      description:
        "Teams interact with an intelligent operational layer capable of reasoning across organizational knowledge.",
    },
  ];

  return (
    <div className="relative px-6 py-40 overflow-hidden">

      {/* Background Glow */}
      <div className="absolute w-[500px] h-[500px] bg-purple-500/10 blur-3xl rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>

      <div className="relative max-w-5xl mx-auto">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          viewport={{ once: true }}
          className="text-center"
        >

          <h2 className="text-4xl md:text-6xl font-bold">
            Intelligence Workflow
          </h2>

          <p className="mt-6 text-slate-400 text-lg max-w-3xl mx-auto leading-relaxed">
            Cortex transforms enterprise knowledge into an intelligent semantic
            operating layer through a continuously evolving AI pipeline.
          </p>

        </motion.div>

        {/* Timeline */}
        <div className="relative mt-24">

          {/* Vertical Line */}
          <div className="absolute left-4 top-0 bottom-0 w-[2px] bg-gradient-to-b from-cyan-500 via-purple-500 to-transparent"></div>

          <div className="space-y-20">

            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.8,
                  delay: index * 0.15,
                }}
                viewport={{ once: true }}
                className="relative pl-16"
              >

                {/* Node */}
                <div className="absolute left-0 top-1 w-8 h-8 rounded-full bg-slate-950 border border-cyan-400 flex items-center justify-center">

                  <div className="w-3 h-3 rounded-full bg-cyan-300"></div>

                </div>

                {/* Content */}
                <div className="border border-slate-800 bg-slate-900/40 backdrop-blur-xl rounded-3xl p-8">

                  <h3 className="text-2xl font-semibold">
                    {step.title}
                  </h3>

                  <p className="mt-4 text-slate-400 leading-relaxed text-lg">
                    {step.description}
                  </p>

                </div>

              </motion.div>
            ))}

          </div>

        </div>

      </div>

    </div>
  );
}

export default WorkflowTimeline;