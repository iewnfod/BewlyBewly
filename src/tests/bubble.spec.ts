import { describe, expect, it } from 'vitest'

import type { TribeeDynAllData, TribeeDynAllResult, TribeeInfo } from '~/models/bubble/bubble'
import { getBubbleHomeUrl, getBubbleIdFromUrl, resolveJoinedBubbles } from '~/utils/bubble'

function makeInfo(id: string, title: string): TribeeInfo {
  return {
    id,
    title,
    sub_title: `${title} sub`,
    face_url: `//i0.hdslb.com/${id}.jpg`,
    jump_uri: `https://www.bilibili.com/bubble/home/${id}`,
  }
}

function makeSite(id: string, title: string) {
  return { id, title, sub_title: `${title} sub`, face_url: `//i0.hdslb.com/${id}.jpg` }
}

function makeRes(data?: TribeeDynAllData, code = 0): TribeeDynAllResult {
  return { code, message: '', ttl: 1, data }
}

// The response of a bubble page when the user is logged in and has joined some bubbles
function makeResWithMyBubbles(list: TribeeInfo[], requested: TribeeInfo = makeInfo('22', 'moon')): TribeeDynAllResult {
  return makeRes({
    base_info: { is_joined: true, tribee_info: requested },
    navigation: {
      nav_entries: [
        { navigation_type: 0, basic_info: { title: '我的发帖' } },
        { navigation_type: 1, basic_info: { title: '我的小站' }, joined_other_tribee: { tribee_list: list } },
      ],
    },
  })
}

// The response shape when the user is not logged in
function makeResWithoutNavigation(isJoined = false): TribeeDynAllResult {
  return makeRes({
    base_info: { is_joined: isJoined, tribee_info: makeInfo('22', 'moon') },
    navigation: null,
  })
}

describe('getBubbleIdFromUrl', () => {
  it('should return the bubble id of a bubble home page', () => {
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/home/22')).toBe('22')
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/home/22?category_id=169')).toBe('22')
  })

  it('should return the bubble id of a bubble profile page', () => {
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/profile/22')).toBe('22')
  })

  it('should return the bubble id of the legacy tribee path', () => {
    expect(getBubbleIdFromUrl('https://www.bilibili.com/tribee/home/22')).toBe('22')
  })

  it('should keep ids longer than a safe integer untouched', () => {
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/home/9223372036854775807')).toBe('9223372036854775807')
  })

  it('should return null for pages without a bubble id', () => {
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/home/')).toBeNull()
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/search')).toBeNull()
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/posts')).toBeNull()
    expect(getBubbleIdFromUrl('https://www.bilibili.com/bubble/manage?site_id=22')).toBeNull()
    expect(getBubbleIdFromUrl('https://www.bilibili.com/')).toBeNull()
    expect(getBubbleIdFromUrl('https://space.bilibili.com/22')).toBeNull()
  })
})

describe('getBubbleHomeUrl', () => {
  it('should return the home page url of a bubble', () => {
    expect(getBubbleHomeUrl('22')).toBe('https://www.bilibili.com/bubble/home/22')
  })

  it('should keep ids longer than a safe integer untouched', () => {
    expect(getBubbleHomeUrl('9223372036854775807')).toBe('https://www.bilibili.com/bubble/home/9223372036854775807')
  })
})

describe('resolveJoinedBubbles', () => {
  it('should keep the cached list when the request failed', () => {
    const cached = [makeSite('50', 'a')]

    expect(resolveJoinedBubbles(cached, makeRes(undefined, -101), '22')).toEqual(cached)
    expect(resolveJoinedBubbles(cached, makeRes(undefined), '22')).toEqual(cached)
    expect(resolveJoinedBubbles(cached, undefined, '22')).toEqual(cached)
  })

  it('should use the "我的小站" list when it contains the requested bubble', () => {
    const res = makeResWithMyBubbles([makeInfo('50', 'a'), makeInfo('317', 'b')], makeInfo('317', 'b'))

    expect(resolveJoinedBubbles([makeSite('99', 'stale')], res, '317')).toEqual([makeSite('50', 'a'), makeSite('317', 'b')])
  })

  it('should only keep the fields of a bubble site', () => {
    const res = makeResWithMyBubbles([makeInfo('50', 'a')])

    expect(resolveJoinedBubbles([], res, '22')[0]).not.toHaveProperty('jump_uri')
  })

  it('should add the requested bubble to the front when the list does not contain it', () => {
    const res = makeResWithMyBubbles([makeInfo('50', 'a')])

    expect(resolveJoinedBubbles([], res, '22')).toEqual([makeSite('22', 'moon'), makeSite('50', 'a')])
  })

  it('should use the requested id when the bubble info has no id', () => {
    const res = makeResWithMyBubbles([], { title: 'moon', face_url: '//i0.hdslb.com/22.jpg' })

    expect(resolveJoinedBubbles([], res, '22')).toEqual([
      { id: '22', title: 'moon', sub_title: '', face_url: '//i0.hdslb.com/22.jpg' },
    ])
  })

  it('should remove duplicated bubbles by id', () => {
    const res = makeResWithMyBubbles([makeInfo('50', 'a'), makeInfo('50', 'a')])

    expect(resolveJoinedBubbles([], res, '22')).toEqual([makeSite('22', 'moon'), makeSite('50', 'a')])
  })

  it('should only contain the requested bubble when the user joined no other bubble', () => {
    expect(resolveJoinedBubbles([makeSite('99', 'stale')], makeResWithMyBubbles([]), '22')).toEqual([makeSite('22', 'moon')])
  })

  it('should merge the requested bubble into the cached list when the entry is missing', () => {
    const cached = [makeSite('50', 'a'), makeSite('317', 'b')]

    expect(resolveJoinedBubbles(cached, makeResWithoutNavigation(true), '22')).toEqual([makeSite('22', 'moon'), ...cached])
  })

  it('should update the info of the requested bubble in the cached list', () => {
    const res = makeRes({
      base_info: { is_joined: true, tribee_info: makeInfo('317', 'renamed') },
      navigation: null,
    })

    expect(resolveJoinedBubbles([makeSite('50', 'a'), makeSite('317', 'old')], res, '317'))
      .toEqual([makeSite('50', 'a'), makeSite('317', 'renamed')])
  })

  it('should treat a missing tribee_list as a missing entry', () => {
    const res = makeRes({
      base_info: { is_joined: true, tribee_info: makeInfo('22', 'moon') },
      navigation: { nav_entries: [{ navigation_type: 1, joined_other_tribee: { tribee_list: null } }] },
    })

    expect(resolveJoinedBubbles([makeSite('50', 'a')], res, '22')).toEqual([makeSite('22', 'moon'), makeSite('50', 'a')])
  })

  it('should drop the requested bubble when the user has left it', () => {
    const res = makeResWithMyBubbles([makeInfo('22', 'moon'), makeInfo('50', 'a')])
    res.data!.base_info!.is_joined = false

    expect(resolveJoinedBubbles([], res, '22')).toEqual([makeSite('50', 'a')])
  })

  it('should drop the requested bubble from the cached list when the entry is missing', () => {
    const cached = [makeSite('22', 'moon'), makeSite('50', 'a')]

    expect(resolveJoinedBubbles(cached, makeResWithoutNavigation(), '22')).toEqual([makeSite('50', 'a')])
  })

  it('should not change the cached list when the user is not logged in', () => {
    const res = makeRes(undefined, -101)
    const cached = [makeSite('50', 'a')]

    expect(resolveJoinedBubbles(cached, res, '22')).toEqual(cached)
  })
})
