interface LayoutProps {
  children: React.ReactNode
}

/** 通用页面布局（供内容页使用，首页不使用） */
export default function Layout({ children }: LayoutProps) {
  return (
    <div className="relative w-full h-full bg-gray-950">
      <main className="w-full h-full overflow-auto pt-16">
        {children}
      </main>
    </div>
  )
}
