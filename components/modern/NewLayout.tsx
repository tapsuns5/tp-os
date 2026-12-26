import React, { useState, useEffect, useCallback } from "react";
import { EXPERIENCES, PROJECTS, BIO, getBlogPosts } from "../../constants/data";
import { BlogPost } from "../../types";
import BlogPostPage from "../BlogPostPage";
import { House } from "../icons/house";
import { User } from "../icons/user";
import { Folder } from "../icons/folder";
import { Pen } from "../icons/pen";
import { Briefcase } from "../icons/briefcase";
import { ScanSearch } from "../icons/scan-search";
import { Mail } from "../icons/mail";
import { Menu } from "../icons/menu";
import { X } from "../icons/x";

type Tab = "home" | "about" | "projects" | "writing" | "work";
type Theme = "light" | "dark" | "auto";

const TABS: Tab[] = ["home", "about", "projects", "writing", "work"];

const tabFromPath = (pathname: string): Tab | null => {
  if (pathname === "/" || /^\/home\/?$/.test(pathname)) return "home";
  const match = pathname.match(/^\/([a-z]+)\/?$/);
  return match && TABS.includes(match[1] as Tab) ? (match[1] as Tab) : null;
};

const pathForTab = (tab: Tab): string => (tab === "home" ? "/" : `/${tab}`);

const postSlugFromPath = (pathname: string): string | null => {
  const match = pathname.match(/^\/writing\/([^/.]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
};

const NAV_ITEMS: { id: Tab; label: string; shortcut: string; icon: React.ElementType }[] = [
  { id: "home", label: "Home", shortcut: "1", icon: House },
  { id: "about", label: "About", shortcut: "2", icon: User },
  { id: "projects", label: "Projects", shortcut: "3", icon: Folder },
  { id: "writing", label: "Writing", shortcut: "4", icon: Pen },
  { id: "work", label: "Work", shortcut: "5", icon: Briefcase },
];

const RESOURCE_ITEMS: {
  label: string;
  shortcut: string;
  url: string;
  icon: React.ElementType;
}[] = [
  {
    label: "VibeCheck",
    shortcut: "6",
    url: "https://github.com/tapsuns5/VibeCheck-Scanner",
    icon: ScanSearch,
  },
];

const X_PROFILE_URL = "https://x.com/Tyler_Palmer9";
const X_USERNAME = new URL(X_PROFILE_URL).pathname.split("/").filter(Boolean)[0] ?? "";
const X_AVATAR_URL = `https://unavatar.io/x/${X_USERNAME}`;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function renderBio(bio: string): React.ReactNode[] {
  const tokens = bio.split(/(\[[^\]]+\])/);
  return tokens.map((token, i) => {
    switch (token) {
      case "[PROFILE_PIC]":
        return <img key={i} src="/profile-pic-um.png" alt="Profile" className="inline-block w-10 h-10 rounded-full mx-1 align-middle" style={{ border: "1px solid var(--border)", padding: "3px" }} />;
      case "[SCHEEME_ICON]":
        return <img key={i} src="/scheemeIcon.png" alt="Scheeme" className="inline-block w-8 h-8 mx-1 align-middle cursor-pointer rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} onClick={() => window.open("https://tryscheeme.com", "_blank")} />;
      case "[X_ICON]":
        return <img key={i} src="/x-icon.png" alt="X" className="inline-block w-7 h-7 mx-1 align-middle cursor-pointer rounded-md" style={{ border: "1px solid var(--border)", padding: "4px", background: "#000" }} onClick={() => window.open("https://x.com/Tyler_Palmer9", "_blank")} />;
      case "[TEAMSNAP_ICON]":
        return <img key={i} src="/teamsnapone.png" alt="TeamSnap" className="inline-block w-8 h-8 mx-1 align-middle rounded-lg" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      case "[MIAMI_LOGO]":
        return <img key={i} src="/Miami_Hurricanes_logo.svg" alt="Miami" className="inline-block w-8 h-8 mx-1 align-middle rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      case "[MIAMI_HEAT_LOGO]":
        return <img key={i} src="/miami-heat-logo-vice-symbol.png" alt="Heat" className="inline-block w-8 h-8 mx-1 align-middle rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      case "[MIAMI_DOLPHINS_LOGO]":
        return <img key={i} src="/miami_dolphins_1997-2002.png" alt="Dolphins" className="inline-block w-8 h-8 mx-1 align-middle rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      case "[FLORIDA_PANTHERS_LOGO]":
        return <img key={i} src="/Florida_Panthers_2016_logo.svg" alt="Panthers" className="inline-block w-8 h-8 mx-1 align-middle rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      case "[FLORIDA_MARLINS_LOGO]":
        return <img key={i} src="/florida-marlins.png" alt="Marlins" className="inline-block w-8 h-8 mx-1 align-middle rounded-md" style={{ border: "1px solid var(--border)", padding: "4px" }} />;
      default:
        return token.split("\n").map((line, li) => {
          // Wrap emoji characters in bordered spans
          const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{27BF}]/u;
          const parts = line.split(/([\u{1F300}-\u{1F9FF}\u{2600}-\u{27BF}])/u);
          return (
            <React.Fragment key={i + "-" + li}>
              {li > 0 && <br />}
              {parts.map((part, pi) =>
                emojiRegex.test(part) ? (
                  <span key={pi} className="inline-flex items-center justify-center mx-1 rounded-md" style={{ border: "1px solid var(--border)", padding: "3px", fontSize: "20px", lineHeight: "1" }}>{part}</span>
                ) : (
                  <React.Fragment key={pi}>{part}</React.Fragment>
                )
              )}
            </React.Fragment>
          );
        });
    }
  });
}

const NewLayout: React.FC<{ onSwitchToRetro?: () => void }> = ({ onSwitchToRetro }) => {
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [booting, setBooting] = useState(false);
  const [theme, setTheme] = useState<Theme>("auto");
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const [loadingBlogs, setLoadingBlogs] = useState(true);

  useEffect(() => {
    const applyTheme = () => {
      const effective = theme === "auto"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
      document.documentElement.setAttribute("data-theme", effective);
    };
    applyTheme();
    if (theme === "auto") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme();
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, [theme]);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const posts = await getBlogPosts();
        setBlogPosts(posts);
      } catch (e) {
        console.error("Failed to load blog posts:", e);
      } finally {
        setLoadingBlogs(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const post = postSlugFromPath(window.location.pathname);
    if (post) {
      setSelectedPost(post);
      setActiveTab("writing");
      return;
    }
    const tab = tabFromPath(window.location.pathname);
    if (tab) {
      setActiveTab(tab);
      return;
    }
    // Legacy ?tab= links still work — normalize to the path route
    const legacyTab = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (legacyTab && TABS.includes(legacyTab)) {
      setActiveTab(legacyTab);
      window.history.replaceState({}, "", pathForTab(legacyTab));
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const post = postSlugFromPath(window.location.pathname);
      setSelectedPost(post);
      setActiveTab(post ? "writing" : (tabFromPath(window.location.pathname) ?? "home"));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const updateTab = useCallback((tab: Tab) => {
    setActiveTab(tab);
    setSelectedPost(null);
    setSidebarOpen(false);
    window.history.pushState({}, "", pathForTab(tab));
  }, []);

  const selectPost = useCallback((slug: string | null) => {
    setSelectedPost(slug);
    if (slug) setActiveTab("writing");
    window.history.pushState({}, "", slug ? `/writing/${slug}/` : "/writing");
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key;
      const navItem = NAV_ITEMS.find((n) => n.shortcut === key);
      if (navItem) {
        e.preventDefault();
        updateTab(navItem.id);
        return;
      }
      const resItem = RESOURCE_ITEMS.find((r) => r.shortcut === key);
      if (resItem) {
        e.preventDefault();
        window.open(resItem.url, "_blank");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [updateTab]);

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={
          "layout-sidebar flex flex-col h-full transition-all duration-300 z-50 " +
          (isMobile ? "fixed w-[240px]" : "relative w-[240px] flex-shrink-0") +
          (isMobile && !sidebarOpen ? " -translate-x-full" : " translate-x-0")
        }
      >
        <div className="flex flex-col h-full p-4 min-w-[240px]">
          <div className="mb-6 px-2 pt-2">
            <img src="/profile-pic.png" alt="Tyler Palmer" className="w-10 h-10 rounded-lg object-cover" />
          </div>

          <nav className="flex-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className={"nav-item " + (activeTab === item.id ? "nav-item-active" : "")}
                  onClick={() => updateTab(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>
              );
            })}

            <div className="nav-divider">Resources</div>
            {RESOURCE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="nav-item" onClick={() => window.open(item.url, "_blank")}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>
              );
            })}

            <div className="nav-divider">Stay in touch</div>
            <a className="nav-item" href="mailto:yo@tylerpalmer5.com">
              <Mail size={18} />
              <span>Contact</span>
            </a>
            <a className="nav-item" href={X_PROFILE_URL} target="_blank" rel="noopener noreferrer" aria-label={`Open @${X_USERNAME} on X`}>
              <img
                src={X_AVATAR_URL}
                alt=""
                className="w-5 h-5 rounded-full object-cover border"
                style={{ borderColor: "var(--border)" }}
                onError={(e) => { e.currentTarget.src = "/profile-pic.png"; }}
              />
              <span
                className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)", color: "var(--text)" }}
              >
                @{X_USERNAME}
              </span>
              <span className="ml-auto text-[14px] opacity-50">↗</span>
            </a>
          </nav>

          <div className="pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            {onSwitchToRetro && (
              <div
                className={"retro-boot" + (booting ? " retro-boot-on" : "")}
                role="button"
                aria-label="Boot into Retro OS"
                onClick={() => {
                  if (booting) return;
                  setBooting(true);
                  window.setTimeout(onSwitchToRetro, 550);
                }}
              >
                <span className="retro-boot-label">
                  <span className="retro-boot-crt" />
                  {booting ? "BOOTING…" : "RETRO OS"}
                </span>
                <span className="retro-switch">
                  <span className="retro-switch-knob" />
                </span>
              </div>
            )}
            <div className="theme-toggle">
              {(["light", "dark", "auto"] as Theme[]).map((t) => (
                <div
                  key={t}
                  className={"theme-tab " + (theme === t ? "theme-tab-active" : "")}
                  onClick={() => setTheme(t)}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {isMobile && (
          <header className="h-14 flex items-center px-4 border-b" style={{ borderColor: "var(--border)" }}>
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1" style={{ color: "var(--text-secondary)" }}>
              {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </header>
        )}

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 md:py-12 pb-24">
            {selectedPost ? (
              <BlogPostPage slug={selectedPost} onBack={() => selectPost(null)} />
            ) : (
              <div className="animate-fade-in" key={activeTab}>
                {activeTab === "home" && (
                  <HomeView
                    blogPosts={blogPosts}
                    loadingBlogs={loadingBlogs}
                    onPostSelect={selectPost}
                    onViewAll={(tab: Tab) => updateTab(tab)}
                  />
                )}
                {activeTab === "about" && <AboutView />}
                {activeTab === "projects" && <ProjectsView />}
                {activeTab === "writing" && (
                  <WritingView
                    blogPosts={blogPosts}
                    loadingBlogs={loadingBlogs}
                    onPostSelect={selectPost}
                  />
                )}
                {activeTab === "work" && <WorkView />}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

/* ---------- Views ---------- */

const HomeView: React.FC<{
  blogPosts: BlogPost[];
  loadingBlogs: boolean;
  onPostSelect: (id: string) => void;
  onViewAll: (tab: Tab) => void;
}> = ({ blogPosts, loadingBlogs, onPostSelect, onViewAll }) => (
  <div className="space-y-16">
    <div>
      <img
        src="/profile-pic-um.png"
        alt="Tyler Palmer"
        className="w-14 h-14 rounded-full object-cover mb-6"
        style={{ border: "1px solid var(--border)", padding: "3px" }}
      />
      <p className="text-lg leading-relaxed max-w-xl font-medium" style={{ color: "var(--text)" }}>
        {renderBio(BIO.replace("[PROFILE_PIC] ", ""))}
      </p>
    </div>

    {/* Updates */}
    <section>
      <div className="flex justify-between items-center mb-6">
        <h2 className="section-title">Work Experience</h2>
        <span className="view-all-link" onClick={() => onViewAll("work")}>View All</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {EXPERIENCES.slice(0, 4).map((exp) => (
          <div key={exp.company} className="tile-card">
            <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--text)" }}>{exp.company}</h3>
            <p className="text-xs mb-2" style={{ color: "var(--text-secondary)" }}>{exp.role}</p>
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>{exp.description}</p>
            <p className="text-[11px] mt-3 font-medium" style={{ color: "var(--text-muted)" }}>{exp.period}</p>
          </div>
        ))}
      </div>
    </section>

    {/* Projects */}
    <section>
      <div className="flex justify-between items-center mb-6">
        <h2 className="section-title">Projects</h2>
        <span className="view-all-link" onClick={() => onViewAll("projects")}>View All</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PROJECTS.map((proj) => (
          <div
            key={proj.title}
            className="tile-card"
            onClick={() => proj.url ? window.open(proj.url, "_blank") : undefined}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--bg-hover)" }}>
                {proj.iconType === "image" ? (
                  <img src={proj.icon} alt={proj.title} className="w-7 h-7 object-contain" />
                ) : (
                  <span className="text-lg">{proj.icon}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                  {proj.title}{proj.url && <span className="ml-1 opacity-40 text-xs">↗</span>}
                </h3>
              </div>
            </div>
            <p className="text-xs leading-relaxed mb-3" style={{ color: "var(--text-secondary)" }}>{proj.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {proj.tech.map((t) => (
                <span key={t} className="text-[10px] font-medium px-2 py-0.5 rounded" style={{ background: "var(--bg-hover)", color: "var(--text-muted)" }}>{t}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>

    {/* Recent Writing */}
    <section>
      <div className="flex justify-between items-center mb-6">
        <h2 className="section-title">Recent Writing</h2>
        <span className="view-all-link" onClick={() => onViewAll("writing")}>View All</span>
      </div>
      <ul className="space-y-5">
        {loadingBlogs ? (
          <li className="text-sm" style={{ color: "var(--text-muted)" }}>Loading posts...</li>
        ) : (
          blogPosts.slice(0, 3).map((post) => (
            <li key={post.id}>
              <div
                className="group flex items-start justify-between gap-4 cursor-pointer"
                onClick={() => onPostSelect(post.id)}
              >
                <div>
                  <div className="flex gap-2 mb-1">
                    {post.tags.map((t) => (
                      <span key={t} className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>{t}</span>
                    ))}
                  </div>
                  <h3 className="text-sm font-semibold transition-opacity group-hover:opacity-70" style={{ color: "var(--text)" }}>{post.title}</h3>
                </div>
                <span className="text-[11px] font-mono flex-shrink-0" style={{ color: "var(--text-muted)" }}>{post.date}</span>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  </div>
);

const AboutView: React.FC = () => (
  <div className="space-y-8">
    <h1 className="text-3xl font-bold" style={{ color: "var(--text)" }}>About</h1>
    <p className="text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>{renderBio(BIO)}</p>
    <div className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
      <h2 className="section-title mb-4">Connect</h2>
      <div className="flex gap-4">
        <img src="/logo-black.png" alt="X" className="w-5 h-5 cursor-pointer opacity-70 hover:opacity-100 transition-opacity x-icon-light" onClick={() => window.open("https://x.com/Tyler_Palmer9", "_blank")} />
        <img src="/x-icon.png" alt="X" className="w-5 h-5 cursor-pointer opacity-70 hover:opacity-100 transition-opacity x-icon-dark" onClick={() => window.open("https://x.com/Tyler_Palmer9", "_blank")} />
        <img src="/github-icon-light.svg" alt="GitHub" className="w-5 h-5 cursor-pointer opacity-70 hover:opacity-100 transition-opacity" onClick={() => window.open("https://github.com/tapsuns5", "_blank")} />
        <img src="/linkedin-icon.png" alt="LinkedIn" className="w-5 h-5 cursor-pointer opacity-70 hover:opacity-100 transition-opacity" onClick={() => window.open("https://www.linkedin.com/in/tylerpalmer9/", "_blank")} />
      </div>
    </div>
  </div>
);

const ProjectsView: React.FC = () => (
  <div className="space-y-8">
    <h1 className="text-3xl font-bold" style={{ color: "var(--text)" }}>Projects</h1>
    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>My projects and creations.</p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {PROJECTS.map((proj) => (
        <div
          key={proj.title}
          className="tile-card"
          onClick={() => proj.url ? window.open(proj.url, "_blank") : undefined}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ background: "var(--bg-hover)" }}>
              {proj.iconType === "image" ? (
                <img src={proj.icon} alt={proj.title} className="w-8 h-8 object-contain" />
              ) : (
                <span className="text-xl">{proj.icon}</span>
              )}
            </div>
            {proj.url && <span className="text-sm opacity-40">↗</span>}
          </div>
          <h3 className="text-base font-bold mb-2" style={{ color: "var(--text)" }}>{proj.title}</h3>
          <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>{proj.description}</p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {proj.tech.map((t) => (
              <span key={t} className="text-[10px] font-medium px-2 py-0.5 rounded uppercase tracking-wider" style={{ background: "var(--bg-hover)", color: "var(--text-muted)" }}>{t}</span>
            ))}
          </div>
          {proj.githubUrl && (
            <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: "var(--text-secondary)" }} onClick={(e) => e.stopPropagation()}>
              <img src="/github-icon-light.svg" alt="GitHub" className="w-4 h-4" />
              View Code
            </a>
          )}
        </div>
      ))}
    </div>
  </div>
);

const WritingView: React.FC<{
  blogPosts: BlogPost[];
  loadingBlogs: boolean;
  onPostSelect: (id: string) => void;
}> = ({ blogPosts, loadingBlogs, onPostSelect }) => {
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const allTags = [...new Set(blogPosts.flatMap((p) => p.tags))];
  const selectedTag = activeTag && allTags.includes(activeTag) ? activeTag : null;
  const filteredPosts = selectedTag
    ? blogPosts.filter((p) => p.tags.includes(selectedTag))
    : blogPosts;

  const tagChipClass =
    "text-[10px] font-medium px-2 py-0.5 rounded uppercase tracking-wider";
  const tagChipStyle = (active: boolean): React.CSSProperties => ({
    background: active ? "#3b82f6" : "var(--bg-hover)",
    color: active ? "#fff" : "var(--text-muted)",
  });

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold" style={{ color: "var(--text)" }}>Writing</h1>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>My thoughts on design, engineering, and everything in between.</p>
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            className={tagChipClass}
            style={tagChipStyle(selectedTag === null)}
            onClick={() => setActiveTag(null)}
          >
            All
          </button>
          {allTags.map((t) => (
            <button
              key={t}
              className={tagChipClass}
              style={tagChipStyle(selectedTag === t)}
              onClick={() => setActiveTag(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-8">
        {loadingBlogs ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading posts...</p>
        ) : (
          filteredPosts.map((post) => (
            <article key={post.id} className="cursor-pointer group" onClick={() => onPostSelect(post.id)}>
              <p className="text-[11px] font-mono mb-2 uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>{post.date}</p>
              <h3 className="text-xl font-bold mb-3" style={{ color: "var(--text)" }}>{post.title}</h3>
              {post.tags.length > 0 && (
                <div className="flex gap-2 mb-3">
                  {post.tags.map((t) => (
                    <span
                      key={t}
                      className={tagChipClass}
                      style={tagChipStyle(false)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTag(t);
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{post.excerpt}</p>
              <div className="mt-3 text-xs font-medium" style={{ color: "#3b82f6" }}>
                Read article <span className="group-hover:translate-x-1 inline-block transition-transform">→</span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

const WorkView: React.FC = () => (
  <div className="space-y-8">
    <h1 className="text-3xl font-bold" style={{ color: "var(--text)" }}>Work Experience</h1>
    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Companies I have worked for and things I have done.</p>
    <div className="space-y-0">
      {EXPERIENCES.map((exp, idx) => (
        <div key={exp.company} className="relative pl-8 pb-10 last:pb-0">
          <div className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full border-2 z-10" style={{ background: "var(--bg)", borderColor: "var(--text-muted)" }} />
          {idx < EXPERIENCES.length - 1 && (
            <div className="absolute left-[4px] top-5 bottom-0 w-[1px]" style={{ background: "var(--border)" }} />
          )}
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-baseline mb-2">
            <h3 className="text-base font-bold" style={{ color: "var(--text)" }}>{exp.company}</h3>
            <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>{exp.period}</span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: "var(--text-secondary)" }}>{exp.role}</p>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{exp.description}</p>
          {exp.achievements.length > 0 && (
            <ul className="mt-3 space-y-1">
              {exp.achievements.map((a, i) => (
                <li key={i} className="text-xs leading-relaxed flex items-start gap-2" style={{ color: "var(--text-secondary)" }}>
                  <span style={{ color: "var(--text-muted)" }}>•</span>
                  {a}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  </div>
);

export default NewLayout;
