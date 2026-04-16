import { Link } from 'react-router-dom'

export default function Hero() {
  return (
    <section className="py-20 px-4 text-center bg-gradient-to-b from-brand-50 to-white">
      <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 leading-tight">
        AI Image Processing
        <br />
        <span className="text-brand-600">100% in Your Browser</span>
      </h1>
      <p className="mt-6 text-lg md:text-xl text-gray-600 max-w-2xl mx-auto">
        Remove backgrounds, denoise, and upscale images using ONNX models running
        locally via WebGPU &amp; WebAssembly. <strong>Your files never leave your device.</strong>
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link
          to="/remove-bg"
          className="px-8 py-3 bg-brand-600 text-white rounded-xl font-semibold hover:bg-brand-700 transition shadow-lg shadow-brand-600/25"
        >
          Remove Background →
        </Link>
        <Link
          to="/denoise"
          className="px-8 py-3 bg-white text-brand-700 rounded-xl font-semibold border-2 border-brand-200 hover:border-brand-400 transition"
        >
          Denoise / Upscale
        </Link>
      </div>
      <div className="mt-12 flex justify-center gap-8 text-sm text-gray-500">
        <span>🔒 Zero uploads</span>
        <span>⚡ WebGPU accelerated</span>
        <span>💰 Free to use</span>
      </div>
    </section>
  )
}
