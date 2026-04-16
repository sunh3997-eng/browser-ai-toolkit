import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Home from './pages/Home'
import RemoveBackground from './pages/RemoveBackground'
import Denoise from './pages/Denoise'
import BatchProcess from './pages/BatchProcess'

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/remove-bg" element={<RemoveBackground />} />
          <Route path="/denoise" element={<Denoise />} />
          <Route path="/batch" element={<BatchProcess />} />
        </Routes>
      </main>
      <footer className="bg-gray-900 text-gray-400 text-center py-6 text-sm">
        © 2026 Browser AI Toolkit — All processing happens in your browser. Your files never leave your device.
      </footer>
    </div>
  )
}
