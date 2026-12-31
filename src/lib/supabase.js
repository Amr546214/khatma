import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not defined.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export async function getUserDeceasedMemberships(userId) {
  console.log('Current user id:', userId)

  const { data, error } = await supabase
    .from('deceased_members')
    .select(`
      id,
      deceased_id,
      role,
      joined_at,
      deceased_people (
        id,
        name,
        image_url,
        created_at
      )
    `)
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })

  console.log('Joined deceased raw data:', data)
  console.log('Joined deceased error:', error)

  if (error) {
    throw error
  }

  const joined = (data || [])
    .map((row) => {
      const person = Array.isArray(row.deceased_people)
        ? row.deceased_people[0]
        : row.deceased_people

      if (!person) {
        return null
      }

      return {
        membership_id: row.id,
        deceased_id: row.deceased_id,
        role: row.role,
        joined_at: row.joined_at,
        id: person.id,
        name: person.name,
        image_url: person.image_url,
        created_at: person.created_at,
      }
    })
    .filter(Boolean)

  return joined
}

export async function uploadDeceasedImage(imageFile, userId) {
  const safeFilename = `${Date.now()}-${imageFile.name.replace(/\s+/g, '-')}`
  const filePath = `${userId}/${safeFilename}`

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('deceased-images')
    .upload(filePath, imageFile)

  if (uploadError) {
    console.error('Supabase storage upload error:', uploadError)
    throw uploadError
  }

  const { data: publicUrlData, error: urlError } = await supabase.storage
    .from('deceased-images')
    .getPublicUrl(filePath)

  if (urlError) {
    console.error('Supabase getPublicUrl error:', urlError)
    throw urlError
  }

  return publicUrlData.publicUrl
}

export async function searchDeceasedPeopleByName(searchTerm) {
  const trimmedTerm = searchTerm.trim()
  console.log('Searching deceased_people for term:', trimmedTerm)

  const { data, error } = await supabase
    .from('deceased_people')
    .select('*')
    .ilike('name', `%${trimmedTerm}%`)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error searching deceased_people:', error)
    throw error
  }

  return data || []
}

export async function getAllDeceased() {
  const { data, error } = await supabase
    .from('deceased_people')
    .select('id,name,image_url,created_at')
    .order('created_at', { ascending: false })

  console.log('[ALL KHATMAS] raw:', data)
  console.log('[ALL KHATMAS] error:', error)

  if (error) {
    throw error
  }

  return data || []
}

export async function joinDeceasedMemberUpsert(userId, deceasedId, role = 'member') {
  const { data, error } = await supabase
    .from('deceased_members')
    .upsert(
      { deceased_id: deceasedId, user_id: userId, role },
      { onConflict: 'deceased_id,user_id' },
    )
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function getDeceasedMembership(userId, deceasedId) {
  const { data, error } = await supabase
    .from('deceased_members')
    .select('id')
    .eq('user_id', userId)
    .eq('deceased_id', deceasedId)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

export async function joinDeceasedMember(userId, deceasedId, role = 'member') {
  const existing = await getDeceasedMembership(userId, deceasedId)
  if (existing) {
    return existing
  }

  const { data, error } = await supabase
    .from('deceased_members')
    .insert({ deceased_id: deceasedId, user_id: userId, role })
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function createDeceasedWithActiveKhatma(name, image_url, userId) {
  const { data: deceased, error: deceasedError } = await supabase
    .from('deceased_people')
    .insert({ name, image_url: image_url || null, created_by: userId })
    .select()
    .single()

  if (deceasedError) {
    throw deceasedError
  }

  const { error: membershipError } = await supabase.from('deceased_members').insert({
    deceased_id: deceased.id,
    user_id: userId,
    role: 'owner',
  })

  if (membershipError) {
    throw membershipError
  }

  const { data: khatma, error: khatmaError } = await supabase
    .from('khatmas')
    .insert({
      deceased_id: deceased.id,
      deceased_name: deceased.name,
      khatma_number: 1,
      status: 'active',
      started_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (khatmaError) {
    throw khatmaError
  }

  const parts = Array.from({ length: 30 }, (_, index) => ({
    id: crypto.randomUUID(),
    khatma_id: khatma.id,
    part_number: index + 1,
    status: 'available',
  }))

  const { error: partsError } = await supabase.from('khatma_parts').insert(parts)
  if (partsError) {
    throw partsError
  }

  return deceased
}

export async function getActiveKhatmaByDeceased(deceasedId) {
  const { data: activeKhatma, error } = await supabase
    .from('khatmas')
    .select('*')
    .eq('deceased_id', deceasedId)
    .eq('status', 'active')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw error
  }

  if (activeKhatma) {
    await ensureKhatmaParts(activeKhatma.id)
    return activeKhatma
  }

  return null
}

export async function getKhatmaParts(khatmaId) {
  const { data, error } = await supabase
    .from('khatma_parts')
    .select('*')
    .eq('khatma_id', khatmaId)
    .order('part_number', { ascending: true })

  if (error) {
    throw error
  }
  return data
}

export async function ensureKhatmaParts(khatmaId) {
  const { data: existingParts, error: fetchError } = await supabase
    .from('khatma_parts')
    .select('part_number')
    .eq('khatma_id', khatmaId)

  if (fetchError) {
    throw fetchError
  }

  const existingNumbers = new Set(existingParts.map((item) => item.part_number))
  const missingParts = []

  for (let partNumber = 1; partNumber <= 30; partNumber += 1) {
    if (!existingNumbers.has(partNumber)) {
      missingParts.push({
        id: crypto.randomUUID(),
        khatma_id: khatmaId,
        part_number: partNumber,
        status: 'available',
      })
    }
  }

  if (missingParts.length > 0) {
    const { error: insertError } = await supabase.from('khatma_parts').insert(missingParts)
    if (insertError) {
      throw insertError
    }
  }

  return getKhatmaParts(khatmaId)
}

export async function reservePartForUser(partId, userId, readerName) {
  const updates = {
    status: 'reserved',
    reserved_by: userId,
    reader_name: readerName || null,
    taken_at: new Date().toISOString(),
  }

  const { data, error } = await supabase
    .from('khatma_parts')
    .update(updates)
    .eq('id', partId)
    .eq('status', 'available')
    .select()
    .single()

  if (error || !data) {
    throw new Error('الجزء غير متاح الآن. حاول جزءًا آخر.')
  }

  return data
}

export async function completeReservedPart(partId, userId) {
  const { data, error } = await supabase
    .from('khatma_parts')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', partId)
    .eq('reserved_by', userId)
    .eq('status', 'reserved')
    .select()
    .single()

  if (error || !data) {
    throw new Error('لا يمكن إكمال هذا الجزء. تأكد أنك من قام بالحجز.')
  }

  return data
}

export async function getDuas() {
  const { data, error } = await supabase
    .from('duas')
    .select('*')
    .eq('category', 'deceased')
    .order('created_at', { ascending: true })

  if (error) {
    throw error
  }

  return data
}

export async function getDeceasedDuaCounts(deceasedId) {
  const { data, error } = await supabase
    .from('deceased_dua_counts')
    .select('dua_id,counter')
    .eq('deceased_id', deceasedId)

  if (error) {
    throw error
  }

  return data
}

export async function incrementDeceasedDuaCounter(deceasedId, duaId) {
  const { data, error } = await supabase.rpc('increment_deceased_dua_counter', {
    p_deceased_id: deceasedId,
    p_dua_id: duaId,
  })

  if (error) {
    throw error
  }

  return data
}

export async function incrementDuaCounter(duaId) {
  const { data, error } = await supabase.rpc('increment_dua_counter', {
    dua_id: duaId,
  })

  if (error) {
    throw error
  }

  return data
}

export async function checkAndCreateNextKhatma(currentKhatma) {
  if (!currentKhatma?.id) {
    return currentKhatma
  }

  const { data: completedParts, error: completedError } = await supabase
    .from('khatma_parts')
    .select('id')
    .eq('khatma_id', currentKhatma.id)
    .eq('status', 'completed')

  if (completedError) {
    throw completedError
  }

  if (!completedParts || completedParts.length < 30) {
    return currentKhatma
  }

  const { error: completeError } = await supabase
    .from('khatmas')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', currentKhatma.id)

  if (completeError) {
    throw completeError
  }

  const nextKhatma = {
    id: crypto.randomUUID(),
    deceased_name: currentKhatma.deceased_name,
    khatma_number: currentKhatma.khatma_number + 1,
    status: 'active',
    started_at: new Date().toISOString(),
  }

  const { data: created, error: createNextError } = await supabase
    .from('khatmas')
    .insert(nextKhatma)
    .select()
    .single()

  if (createNextError) {
    throw createNextError
  }

  await ensureKhatmaParts(created.id)
  return created
}

