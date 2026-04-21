'use client'

import React from 'react'

interface MarkdownRendererProps {
  content: string
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const parseMarkdown = (text: string) => {
    const lines = text.split('\n')
    const elements: React.ReactNode[] = []
    let i = 0

    while (i < lines.length) {
      const line = lines[i]

      // Handle headings (# ## ### etc.)
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
      if (headingMatch) {
        const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6
        const text = headingMatch[2]
        const headingClasses = {
          1: 'text-2xl font-bold text-white mt-6 mb-3',
          2: 'text-xl font-bold text-slate-100 mt-5 mb-2',
          3: 'text-lg font-semibold text-slate-200 mt-4 mb-2',
          4: 'text-base font-semibold text-slate-300 mt-3 mb-2',
          5: 'text-sm font-semibold text-slate-400 mt-2 mb-1',
          6: 'text-xs font-semibold text-slate-500 mt-2 mb-1',
        }
        elements.push(
          React.createElement(`h${level}`, {
            key: i,
            className: headingClasses[level],
          }, text)
        )
        i++
        continue
      }

      // Handle bold and italic within text
      const formatInlineText = (text: string) => {
        const parts: React.ReactNode[] = []
        let lastIndex = 0
        const regex = /\*\*(.+?)\*\*|__(.+?)__|\*(.+?)\*|_(.+?)_|`(.+?)`/g
        let match

        while ((match = regex.exec(text)) !== null) {
          if (match.index > lastIndex) {
            parts.push(text.substring(lastIndex, match.index))
          }

          if (match[1] || match[2]) {
            // Bold
            parts.push(
              <strong key={`bold-${match.index}`} className="font-bold text-white">
                {match[1] || match[2]}
              </strong>
            )
          } else if (match[3] || match[4]) {
            // Italic
            parts.push(
              <em key={`italic-${match.index}`} className="italic text-slate-200">
                {match[3] || match[4]}
              </em>
            )
          } else if (match[5]) {
            // Code
            parts.push(
              <code
                key={`code-${match.index}`}
                className="bg-slate-800/60 text-cyan-300 px-2 py-0.5 rounded text-xs font-mono"
              >
                {match[5]}
              </code>
            )
          }

          lastIndex = regex.lastIndex
        }

        if (lastIndex < text.length) {
          parts.push(text.substring(lastIndex))
        }

        return parts.length > 0 ? parts : text
      }

      // Handle unordered lists
      if (line.match(/^\s*[-*+]\s+/)) {
        const listItems: string[] = []
        while (i < lines.length && lines[i].match(/^\s*[-*+]\s+/)) {
          const itemText = lines[i].replace(/^\s*[-*+]\s+/, '')
          listItems.push(itemText)
          i++
        }
        elements.push(
          <ul key={`ul-${elements.length}`} className="list-disc list-inside text-slate-300 space-y-2 my-3">
            {listItems.map((item, idx) => (
              <li key={idx} className="ml-2">
                {formatInlineText(item)}
              </li>
            ))}
          </ul>
        )
        continue
      }

      // Handle ordered lists
      const orderedListMatch = line.match(/^\s*(\d+)\.\s+/)
      if (orderedListMatch) {
        const listItems: string[] = []
        let listNum = 1
        while (i < lines.length && lines[i].match(/^\s*(\d+)\.\s+/)) {
          const itemText = lines[i].replace(/^\s*(\d+)\.\s+/, '')
          listItems.push(itemText)
          i++
        }
        elements.push(
          <ol key={`ol-${elements.length}`} className="list-decimal list-inside text-slate-300 space-y-2 my-3">
            {listItems.map((item, idx) => (
              <li key={idx} className="ml-2">
                {formatInlineText(item)}
              </li>
            ))}
          </ol>
        )
        continue
      }

      // Handle code blocks (triple backticks)
      if (line.trim().startsWith('```')) {
        const codeLines: string[] = []
        const language = line.replace('```', '').trim() || 'text'
        i++
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        i++ // skip closing ```
        elements.push(
          <pre
            key={`code-${elements.length}`}
            className="bg-slate-900/80 border border-slate-800 rounded-lg p-4 overflow-x-auto my-3"
          >
            <code className="text-xs font-mono text-slate-300 whitespace-pre">
              {codeLines.join('\n')}
            </code>
          </pre>
        )
        continue
      }

      // Handle blockquotes
      if (line.trim().startsWith('>')) {
        const quoteLines: string[] = []
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
          i++
        }
        elements.push(
          <blockquote
            key={`quote-${elements.length}`}
            className="border-l-4 border-blue-500/50 pl-4 italic text-slate-400 my-3"
          >
            {quoteLines.join(' ')}
          </blockquote>
        )
        continue
      }

      // Handle horizontal rules
      if (line.match(/^[-_*]{3,}$/)) {
        elements.push(<hr key={`hr-${elements.length}`} className="border-slate-800 my-4" />)
        i++
        continue
      }

      // Handle empty lines
      if (!line.trim()) {
        i++
        continue
      }

      // Handle paragraphs
      elements.push(
        <p key={i} className="text-slate-300 leading-relaxed my-2">
          {formatInlineText(line)}
        </p>
      )
      i++
    }

    return elements
  }

  return <div className="prose prose-invert max-w-none">{parseMarkdown(content)}</div>
}
