import { useEffect, useState } from "react";
import Workspace from "./components/Workspace";
import DemoWorkspace from "./components/DemoWorkspace";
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
  const [workspace, setWorkspace] = useState(window.location.hash === "#/workspace");
  useEffect(() => {
    const onHashChange = () => {
      setWorkspace(window.location.hash === "#/workspace");
      if (window.location.hash === "#/workspace" || !window.location.hash) window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  if (workspace) return import.meta.env.MODE === "pages" ? <DemoWorkspace /> : <Workspace />;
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
      <div id="features"><Features /></div>

      {/* Workspace */}
      <div id="workspace-preview"><WorkspacePreview /></div>

      {/* Neural Layer */}
      <div id="intelligence"><NeuralGrid /></div>

      {/* Workflow */}
      <div id="architecture"><WorkflowTimeline /></div>

      {/* Mission */}
      <div id="about"><MissionStatement /></div>

      {/* Footer */}
      <Footer />

    </div>
  );
}

export default App;
