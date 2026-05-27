import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import Features from "./components/Features";
import WorkspacePreview from "./components/WorkspacePreview";
import NeuralGrid from "./components/NeuralGrid";
import WorkflowTimeline from "./components/WorkflowTimeline";
import MissionStatement from "./components/MissionStatement";
import Footer from "./components/Footer";

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-hidden">

      <Navbar />

      {/* Hero */}
      <Hero />

      {/* Transition */}
      <div className="h-32 bg-gradient-to-b from-transparent to-slate-950"></div>

      {/* Stats */}
      <Stats />

      {/* Features */}
      <Features />

      {/* Workspace */}
      <WorkspacePreview />

      {/* Neural Layer */}
      <NeuralGrid />

      {/* Workflow */}
      <WorkflowTimeline />

      {/* Mission */}
      <MissionStatement />

      {/* Footer */}
      <Footer />

    </div>
  );
}

export default App;