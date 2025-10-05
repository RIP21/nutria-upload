import type { QueryClient } from "@tanstack/react-query"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <Outlet />
      {/*<TanStackDevtools*/}
      {/*  config={{*/}
      {/*    position: "bottom-right",*/}
      {/*  }}*/}
      {/*  plugins={[*/}
      {/*    {*/}
      {/*      name: "Tanstack Router",*/}
      {/*      render: <TanStackRouterDevtoolsPanel />,*/}
      {/*    },*/}
      {/*  ]}*/}
      {/*/>*/}
    </>
  ),
})
