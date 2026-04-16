interface Props {
  originalUrl: string | null
  resultUrl: string | null
  processing: boolean
  progress?: string
}

export default function ProcessingCanvas({ originalUrl, resultUrl, processing, progress }: Props) {
  if (!originalUrl) return null

  return (
    <div className="grid md:grid-cols-2 gap-6 mt-8">
      {/* Original */}
      <div className="bg-white rounded-2xl shadow p-4">
        <h3 className="text-sm font-medium text-gray-500 mb-3">Original</h3>
        <img src={originalUrl} alt="Original" className="w-full rounded-lg object-contain max-h-96" />
      </div>

      {/* Result */}
      <div className="bg-white rounded-2xl shadow p-4">
        <h3 className="text-sm font-medium text-gray-500 mb-3">Result</h3>
        {processing ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <div className="animate-spin text-3xl mb-4">⚙️</div>
            <p className="text-sm">{progress || 'Processing...'}</p>
          </div>
        ) : resultUrl ? (
          <div>
            <img src={resultUrl} alt="Result" className="w-full rounded-lg object-contain max-h-96" />
            <a
              href={resultUrl}
              download="result.png"
              className="mt-4 inline-block px-6 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition"
            >
              ⬇ Download
            </a>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-300 text-sm">
            Result will appear here
          </div>
        )}
      </div>
    </div>
  )
}
