const base = "inline-flex cursor-pointer items-center justify-center rounded-none border px-5 py-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const buttonStyles = {
  primary: `${base} border-accent bg-accent text-page hover:bg-accent/90`,
  secondary: `${base} border-transparent bg-transparent text-accent hover:bg-button-secondary-hover`,
};
