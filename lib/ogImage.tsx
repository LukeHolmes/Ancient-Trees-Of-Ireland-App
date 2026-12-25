import { ImageResponse } from 'next/og'
import { promises as fs } from 'fs'
import path from 'path'

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = 'image/png'
export const ogAlt =
  'Ancient Trees of Ireland — interactive map of heritage trees from the 2009 Tree Council survey'

async function readHeritageTreeCount(): Promise<number> {
  const filePath = path.join(process.cwd(), 'public', 'data', 'trees.json')
  const raw = await fs.readFile(filePath, 'utf-8')
  const records: unknown = JSON.parse(raw)
  return Array.isArray(records) ? records.length : 0
}

export async function createOgImageResponse(): Promise<ImageResponse> {
  const treeCount = await readHeritageTreeCount()

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(155deg, #0F2318 0%, #1C4A2A 55%, #14311e 100%)',
          padding: '64px 72px',
          fontFamily: 'Georgia, "Times New Roman", serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#C4943A',
            fontSize: 22,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              display: 'flex',
              width: 14,
              height: 14,
              borderRadius: 999,
              background: '#C4943A',
              border: '2px solid #F5F0E8',
            }}
          />
          <div style={{ display: 'flex' }}>Heritage tree map</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              fontSize: 78,
              lineHeight: 1.05,
              color: '#F5F0E8',
              fontWeight: 700,
              maxWidth: 900,
            }}
          >
            <div style={{ display: 'flex' }}>Ancient Trees</div>
            <div style={{ display: 'flex', color: '#C4943A', marginLeft: 18 }}>of Ireland</div>
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 30,
              lineHeight: 1.35,
              color: 'rgba(245, 240, 232, 0.78)',
              maxWidth: 820,
              fontFamily: 'system-ui, sans-serif',
            }}
          >
            Discover Ireland&apos;s living heritage — trees of extraordinary age and significance
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            borderTop: '1px solid rgba(196, 148, 58, 0.35)',
            paddingTop: 28,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', color: '#C4943A', fontSize: 18, letterSpacing: '0.12em' }}>
              2009 TREE COUNCIL SURVEY
            </div>
            <div style={{ display: 'flex', color: 'rgba(245, 240, 232, 0.7)', fontSize: 22 }}>
              Search · filter · share individual trees
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 10,
              padding: '14px 22px',
              borderRadius: 999,
              background: 'rgba(196, 148, 58, 0.14)',
              border: '1px solid rgba(196, 148, 58, 0.5)',
              color: '#C4943A',
            }}
          >
            <div style={{ display: 'flex', fontSize: 36, fontWeight: 700, color: '#F5F0E8' }}>
              {String(treeCount)}
            </div>
            <div style={{ display: 'flex', fontSize: 20 }}>heritage trees</div>
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
    }
  )
}
