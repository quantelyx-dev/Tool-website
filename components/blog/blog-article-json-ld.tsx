import { JsonLd } from "@/lib/seo/json-ld";
import { blogPostingJsonLd } from "@/lib/seo/structured-data";
import type { BlogPost } from "@/lib/blogs/types";

type BlogArticleJsonLdProps = {
  post: BlogPost;
};

export function BlogArticleJsonLd({ post }: BlogArticleJsonLdProps) {
  return <JsonLd data={blogPostingJsonLd(post)} />;
}
