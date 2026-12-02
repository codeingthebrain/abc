export interface ResultImage {
  id: string
  title: string
  description: string
  status: "ready" | "loading" | "missing"
  placeholder: boolean
  imageUrl?: string
}