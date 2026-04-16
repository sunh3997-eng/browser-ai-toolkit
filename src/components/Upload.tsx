import { useCallback, useState, useRef } from 'react'

interface Props {
  onFile: (file: File) => void
  accept?: string
  label?: string
}

export default function Upload({ onFile, accept = 'image/*', label = 'Drop an image here or click to upload' }: Props) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) onFile(file)
    },
    [onFile],
  )

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={e => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`cursor-pointer border-2 border-dashed rounded-2xl p-12 text-center transition ${
        dragging ? 'border-brand-500 bg-brand-50' : 'border-gray-300 hover:border-brand-400 bg-white'
      }`}
    >
      <div className="text-4xl mb-4">📷</div>
      <p className="text-gray-600">{label}</p>
      <p className="text-xs text-gray-400 mt-2">PNG, JPG, WebP up to 20 MB</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
        }}
      />
    </div>
  )
}
