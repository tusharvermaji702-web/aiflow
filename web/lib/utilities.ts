export type Utility = { slug: string; title: string; description: string; group: string };

export const UTILITY_GROUPS = ["Text & developer", "Colour", "Images", "PDF & files", "Audio"];

export const UTILITIES: Utility[] = [
  { slug: "age-calculator", title: "Age Calculator", description: "Exact age in years, months and days.", group: "Text & developer" },
  { slug: "case-converter", title: "Case Converter", description: "UPPER, lower, Title, camelCase, snake_case and more.", group: "Text & developer" },
  { slug: "base64-encoder", title: "Base64 Encoder / Decoder", description: "Encode text to Base64 or decode it back.", group: "Text & developer" },
  { slug: "json-formatter", title: "JSON Formatter", description: "Validate, prettify or minify JSON.", group: "Text & developer" },
  { slug: "diff-checker", title: "Diff Checker", description: "Compare two texts line by line.", group: "Text & developer" },
  { slug: "colour-picker", title: "Colour Picker", description: "Pick a colour and get HEX, RGB and HSL.", group: "Colour" },
  { slug: "colour-inverter", title: "Colour Inverter", description: "Invert a colour or a whole image.", group: "Colour" },
  { slug: "image-resizer", title: "Image Resizer", description: "Resize an image to exact dimensions.", group: "Images" },
  { slug: "image-cropper", title: "Image Cropper", description: "Crop an image to a chosen area.", group: "Images" },
  { slug: "image-converter", title: "Image Converter", description: "Convert between PNG, JPG and WebP.", group: "Images" },
  { slug: "compress-image", title: "Compress Image", description: "Shrink image file size with adjustable quality.", group: "Images" },
  { slug: "image-to-text", title: "Image to Text (OCR)", description: "Extract text from photos, screenshots and scans.", group: "Images" },
  { slug: "metadata-viewer", title: "Metadata Viewer", description: "See the details stored with a file.", group: "Images" },
  { slug: "metadata-remover", title: "Metadata Remover", description: "Strip hidden metadata from an image.", group: "Images" },
  { slug: "images-to-pdf", title: "Images to PDF", description: "Combine images into one PDF.", group: "PDF & files" },
  { slug: "merge-pdf", title: "Merge PDF", description: "Join several PDFs into one.", group: "PDF & files" },
  { slug: "extract-pages", title: "Extract PDF Pages", description: "Pull chosen pages out of a PDF.", group: "PDF & files" },
  { slug: "files-to-zip", title: "Files to ZIP", description: "Bundle several files into a ZIP.", group: "PDF & files" },
  { slug: "audio-converter", title: "Audio Converter", description: "Convert audio to WAV.", group: "Audio" },
  { slug: "audio-trimmer", title: "Audio Trimmer", description: "Cut an audio file to a start and end time.", group: "Audio" },
  { slug: "extract-audio", title: "Extract Audio", description: "Pull the audio track out of a video.", group: "Audio" },
];
