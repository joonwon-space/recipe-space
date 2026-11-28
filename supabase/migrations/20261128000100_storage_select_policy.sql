-- Storage 의 list()/remove() 는 대상 파일을 먼저 select 로 찾는다.
-- select 정책이 없으면 에러 없이 빈 결과가 나와서 삭제가 조용히 실패한다.
-- 버킷이 공개라 파일 읽기는 이미 누구나 가능하므로 select 도 열어 둔다.
create policy "recipe-images: 누구나 조회" on storage.objects
  for select
  using (bucket_id = 'recipe-images');
