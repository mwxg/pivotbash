"use client";

import { useEffect, useState } from "react";

export function CategoryNavigation({ categories }: { categories: string[] }) {
  const [active, setActive] = useState(categories[0]);

  useEffect(() => {
    const headings = categories.map(category => document.getElementById(category.toLowerCase()));
    function updateCategory() {
      const threshold = window.innerHeight / 4;
      let current = categories[0];
      headings.forEach((heading, index) => {
        if (heading && heading.getBoundingClientRect().top <= threshold) current = categories[index];
      });
      // a short final section may never reach the threshold
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      setActive(atEnd ? categories[categories.length - 1] : current);
    }

    updateCategory();
    window.addEventListener("scroll", updateCategory, { passive: true });
    window.addEventListener("resize", updateCategory);
    return () => {
      window.removeEventListener("scroll", updateCategory);
      window.removeEventListener("resize", updateCategory);
    };
  }, [categories]);

  return (
    <nav aria-label="Function categories" className="flex flex-wrap items-center gap-x-4 font-sans text-navigation lg:block lg:border-l lg:border-divider">
      <h2 className="font-semibold text-heading lg:px-4 lg:py-3">Categories</h2>
      {categories.map(category => (
        <a
          key={category}
          href={`#${category.toLowerCase()}`}
          aria-current={active === category ? "location" : undefined}
          className="block border-b-2 border-transparent py-2 font-medium hover:bg-nav-highlight hover:text-accent aria-[current=location]:border-accent aria-[current=location]:text-accent lg:-ml-px lg:border-b-0 lg:border-l-2 lg:px-4"
        >
          {category}
        </a>
      ))}
    </nav>
  );
}
