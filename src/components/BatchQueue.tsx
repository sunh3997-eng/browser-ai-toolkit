import { Link } from 'react-router-dom'

export default function BatchQueue() {
  return (
    <div className="max-w-2xl mx-auto text-center py-20 px-4">
      <div className="text-6xl mb-6">📦</div>
      <h2 className="text-2xl font-bold mb-4">Batch Processing</h2>
      <p className="text-gray-600 mb-8">
        Process up to 100 images at once with our batch queue.
        Upload a folder, pick your tool, and let the AI work through them all — still 100% in your browser.
      </p>
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 mb-8">
        <p className="text-yellow-800 font-medium">🔒 Pro Feature</p>
        <p className="text-yellow-700 text-sm mt-1">
          Batch processing is available on the Pro plan ($9.99/month).
        </p>
      </div>
      <Link
        to="/"
        className="px-6 py-3 bg-brand-600 text-white rounded-xl font-semibold hover:bg-brand-700 transition"
      >
        ← Back to Home
      </Link>
    </div>
  )
}
