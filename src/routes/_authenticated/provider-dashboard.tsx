import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/provider-dashboard')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/_authenticated/provider-dashboard"!</div>
}
