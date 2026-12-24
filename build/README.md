# How the site is built

The public pages are written by a small script. Do not edit `index.html`, `projects.html`, `about.html`, `contact.html`, `404.html` or `work/*.html` by hand: the next build replaces them.

| To change | Edit |
|---|---|
| Words, case studies, experience, tools | `build/pages.js` |
| The home page timeline | the `CLIPS` list in `build/pages.js` (`s` = months after December 2024, `l` = length in months) |
| Colours, type, layout | `assets/css/site.css` |
| Behaviour | `assets/js/site.js` |
| How projects, videos and pictures look | `assets/js/render.js` |
| The resume | `build/resume.html`, then print it to `uploads/docs/Ian-Jay-Macaraeg-Resume.pdf` |

Then run, from the repository folder:

    npm install --no-save esbuild
    node build/build.js --pull

`--pull` downloads the latest videos, projects, pictures and testimonials first.

Videos, projects, pictures, testimonials and credentials added in the admin page appear on the site straight away, without a build. A build only updates the copy that search engines and visitors without JavaScript see.

`assets/css/main.css` and `main.min.css` are only used by `admin.html`.
