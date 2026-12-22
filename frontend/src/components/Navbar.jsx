import { useState } from "react";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-slate-800/50 bg-slate-950/70 backdrop-blur-xl">

      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 md:px-8 py-5">

        {/* Logo */}
        <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Cortex
        </h1>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6 text-slate-300">

          <a
            href="#features"
            className="hover:text-white transition duration-300"
          >
            Features
          </a>

          <a
            href={import.meta.env.MODE === "pages" ? "https://github.com/rishikaguduri/cortex-ai-os#readme" : "/docs"}
            className="hover:text-white transition duration-300"
          >
            Docs
          </a>

          <a
            href="#about"
            className="hover:text-white transition duration-300"
          >
            About
          </a>

          <a href="#/workspace" className="bg-white text-black px-4 py-2 rounded-xl font-medium hover:scale-105 transition duration-300 shadow-lg shadow-white/10">
            {import.meta.env.MODE === "pages" ? "Open demo" : "Login"}
          </a>

        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden border border-slate-700 px-4 py-2 rounded-xl text-slate-300"
        >
          Menu
        </button>

      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950/95 backdrop-blur-xl px-6 py-6 space-y-4 text-slate-300">

          <a
            href="#features"
            className="block hover:text-white transition"
          >
            Features
          </a>

          <a
            href={import.meta.env.MODE === "pages" ? "https://github.com/rishikaguduri/cortex-ai-os#readme" : "/docs"}
            className="block hover:text-white transition"
          >
            Docs
          </a>

          <a
            href="#about"
            className="block hover:text-white transition"
          >
            About
          </a>

          <a href="#/workspace" className="block text-center w-full bg-white text-black py-3 rounded-xl font-medium mt-2">
            {import.meta.env.MODE === "pages" ? "Open demo" : "Login"}
          </a>

        </div>
      )}

    </nav>
  );
}

export default Navbar;
