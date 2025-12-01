export default function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
      </div>
    </div>
  )
}

