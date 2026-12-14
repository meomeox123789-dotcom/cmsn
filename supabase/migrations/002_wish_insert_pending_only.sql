-- Chỉ cho phép khách gửi lời chúc ở trạng thái 'pending'.
-- Bản cũ không kiểm tra status nên ai biết API vẫn có thể tự chèn 'approved'.
drop policy if exists "Anyone can send birthday wishes" on public.birthday_wishes;

create policy "Anyone can send birthday wishes"
on public.birthday_wishes for insert
to anon, authenticated
with check (
  status = 'pending'
  and char_length(trim(sender_name)) between 1 and 40
  and char_length(trim(message)) between 1 and 400
);
