import { escapeHtml, formatTimestamp } from './html.js';

export interface ArticleView {
  id: number;
  title: string;
  body: string;
  img: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function mediaUrl(article: ArticleView): string | null {
  return article.img ? `/media/${article.img}` : null;
}

function nav(links: Array<{ href: string; label: string }>): string {
  const items = links
    .map((l) => `<a href='${l.href}' class="nav-links">${escapeHtml(l.label)}</a>`)
    .join('\n          ');
  return `<header class="site-header">
      <nav class="nav wrap" aria-label="Main navigation">
        <a class="wordmark" href='/' aria-label="Fonting home"
          ><img src="/static/letter-r.png" width="56" height="56" alt="" /><span class="wordmark-text"></span></a>
        <div class="nav-links">
          ${items}
        </div>
      </nav>
      <nav>   <hr>  <hr>  </nav>
</header>`;
}

function scripts(): string {
  return `<script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.4.1/jquery.min.js"></script>
<script src="https://code.jquery.com/jquery-3.4.1.min.js"></script>
<script src="/static/jquery.fancybox.min.js"></script>
<script src="/static/css/script.js"></script>`;
}

function head(): string {
  return `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="shortcut icon" href="/static/logo.png">
<link rel="stylesheet" type="text/css" href="/static/jquery.fancybox.min.css">
<link rel="stylesheet" href="/static/css/style2.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">`;
}

function page(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    ${head()}
    <title>My Blog</title>
</head>
<body>

${body}
${scripts()}

</body>
</html>`;
}

function articleBlock(article: ArticleView, withLinks: boolean): string {
  const url = mediaUrl(article);
  const imgHtml = url
    ? `<center> <div class="imagediv">
                    <a href=${url} data-fancybox data-caption="..">
\t                <img class='pop' src=${url} alt="" />
                    </a>

                </div></center>`
    : '';
  const updated =
    article.updatedAt.getTime() !== article.createdAt.getTime()
      ? `\n                Post updated on : ${formatTimestamp(article.updatedAt)}`
      : '';
  const links = withLinks
    ? `<hr>
                <a href="/create/${article.id}/" class="tooltipedit"> Edit this post.
                <img src="/static/edit.png" width = "16" height = "16"/></a>
                    &nbsp;&nbsp;&nbsp;&nbsp;
                <hr>
                <a href="/delete/${article.id}/" class="tooltipedit" > Delete this post.
                <img src="/static/trash.png" width = "16" height = "16"/></a>
                <hr>`
    : '';
  return `<div class="article">
            <div class="artbody">
                <a class="arttitle" href="/article/${article.id}">${escapeHtml(article.title)}</a>
            </div>
            <hr>
                <div class="artbodynew">
                    ${escapeHtml(article.body)}
                </div>
                <br>


                ${imgHtml}

            <hr>
            <div class="article1">
                Posted on : ${formatTimestamp(article.createdAt)}${updated}
                ${links}
            </div>
        </div>`;
}

export function renderHome(articles: ArticleView[]): string {
  const blocks = articles.map((a) => articleBlock(a, true)).join('\n  <br>\n');
  return page(`${nav([
    { href: '/', label: 'Home.' },
    { href: '/create/', label: 'Post.' },
    { href: 'mailto:r.rajesh@hotmail.ca', label: 'Contact.' },
  ])}

<div class="container">
  ${blocks}
</div>
</div>`);
}

export function renderDetail(article: ArticleView): string {
  return page(`${nav([
    { href: '#', label: 'Detailed View.' },
    { href: '/', label: 'Home.' },
  ])}

<div class="container">
        ${articleBlock(article, true)}
</div>
</div>`);
}

function form(article: ArticleView | null, error: string | null): string {
  const title = article?.title ?? '';
  const body = article?.body ?? '';
  const action = article ? `/create/${article.id}/` : '/create/';
  return `<div class="formfeed">
        <form method="post" action="${action}" enctype="multipart/form-data">
                <p><label for="id_title">Give some title to this post:</label>
                <input type="text" name="title" id="id_title" maxlength="100" value="${escapeHtml(title)}" /></p>
                <p><label for="id_body">Brief description of the post:</label>
                <textarea name="body" id="id_body" rows="10" cols="40">${escapeHtml(body)}</textarea></p>
                <p><label for="id_img">Any Image related to the Content:</label>
                <input type="file" name="img" id="id_img" accept="image/*" /></p>
                ${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
            <button type="submit">Post<span class="fullstopcolor">.</span></button>
        </form>
</div>`;
}

export function renderCreate(article: ArticleView | null, error: string | null): string {
  return page(`${nav([{ href: '/', label: 'Home.' }])}

<div class="container">
<div class="article">

          ${form(article, error)}
</div>
</div>`);
}

export function renderDelete(article: ArticleView): string {
  const url = mediaUrl(article);
  const imgHtml = url
    ? `<center>
                <img src = ${url} style="width: 50%;
                border: 15px solid white; box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.39);" />
            </center>`
    : '';
  return page(`${nav([
    { href: '#', label: 'Delete View.' },
    { href: '/', label: 'Home.' },
  ])}

<div class="container">
<div class="article">
    <a class="arttitle" href="/article/${article.id}">${escapeHtml(article.title)}</a>
    <hr>
    ${escapeHtml(article.body)}
            ${imgHtml}
        </a>Delete?
        <form method="post" action="/delete/${article.id}/">
        Are you sure you want to delete "${escapeHtml(article.title)}" ?<br>
        <br>
        <input type="submit" value="Delete this post." />
    </form>
</div>`);
}

export function renderAbout(articles: ArticleView[]): string {
  const items = articles
    .map((a) => `<li><a href="/article/${a.id}">${escapeHtml(a.title)}</a></li>`)
    .join('\n');
  return page(`${nav([{ href: '/', label: 'Home.' }, { href: '/create/', label: 'Post.' }])}

<div class="container">
<div class="article">
    <div class="artbody"><a class="arttitle">About this blog.</a></div>
    <hr>
    <div class="artbodynew">
        A simple blog. Every post published so far:
        <ul>
        ${items}
        </ul>
    </div>
</div>
</div>`);
}

export function renderNotFound(path: string): string {
  return page(`${nav([{ href: '/', label: 'Home.' }])}

<div class="container">
<div class="article">
    <div class="artbody"><a class="arttitle">Not found.</a></div>
    <hr>
    <div class="artbodynew">There is no page at ${escapeHtml(path)}.</div>
</div>
</div>`);
}

export function renderError(): string {
  return page(`${nav([{ href: '/', label: 'Home.' }])}

<div class="container">
<div class="article">
    <div class="artbody"><a class="arttitle">Something went wrong.</a></div>
    <hr>
    <div class="artbodynew">The server hit an error serving this page. Try again.</div>
</div>
</div>`);
}
