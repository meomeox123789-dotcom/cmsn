-- Cho phép người gửi sửa lời chúc của chính mình (chỉ khi còn 'pending') bằng mã sửa bí mật.
-- Chạy sau 002. Mã gốc chỉ nằm ở trình duyệt/link của người gửi; DB chỉ lưu bản băm SHA-256.
-- Không mở quyền UPDATE trên bảng: mọi thao tác sửa đi qua các hàm bên dưới.

alter table public.birthday_wishes
  add column if not exists edit_token_hash text;

create unique index if not exists birthday_wishes_edit_token_hash_key
  on public.birthday_wishes (edit_token_hash)
  where edit_token_hash is not null;

-- Tạo lời chúc (status luôn 'pending') kèm mã sửa
create or replace function public.create_wish(p_name text, p_message text, p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 40
     or char_length(trim(coalesce(p_message, ''))) not between 1 and 400
     or char_length(coalesce(p_token, '')) < 32 then
    raise exception 'invalid wish';
  end if;

  insert into public.birthday_wishes (sender_name, message, status, edit_token_hash)
  values (trim(p_name), trim(p_message), 'pending',
          encode(sha256(convert_to(p_token, 'utf8')), 'hex'));
end;
$$;

-- Đọc lời chúc theo mã sửa (để điền sẵn vào form)
create or replace function public.get_wish_by_token(p_token text)
returns table (sender_name text, message text, status text)
language sql
security definer
set search_path = public
as $$
  select w.sender_name, w.message, w.status
  from public.birthday_wishes w
  where w.edit_token_hash = encode(sha256(convert_to(p_token, 'utf8')), 'hex')
  limit 1;
$$;

-- Sửa lời chúc: trả về 'ok' | 'locked' (đã duyệt/bị từ chối) | 'not_found'
create or replace function public.update_wish_by_token(p_token text, p_name text, p_message text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := encode(sha256(convert_to(p_token, 'utf8')), 'hex');
  v_status text;
begin
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 40
     or char_length(trim(coalesce(p_message, ''))) not between 1 and 400 then
    raise exception 'invalid wish';
  end if;

  select status into v_status from public.birthday_wishes where edit_token_hash = v_hash;
  if not found then
    return 'not_found';
  end if;
  if v_status <> 'pending' then
    return 'locked';
  end if;

  update public.birthday_wishes
     set sender_name = trim(p_name), message = trim(p_message)
   where edit_token_hash = v_hash and status = 'pending';
  return 'ok';
end;
$$;

grant execute on function public.create_wish(text, text, text) to anon, authenticated;
grant execute on function public.get_wish_by_token(text) to anon, authenticated;
grant execute on function public.update_wish_by_token(text, text, text) to anon, authenticated;
