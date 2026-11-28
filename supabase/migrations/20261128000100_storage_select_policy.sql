-- Storage 의 list()/remove() 는 대상 파일을 먼저 select 로 찾는다.
-- select 정책이 없으면 에러 없이 빈 결과가 나와서 삭제가 조용히 실패한다.
-- 공개 버킷이라 사진 URL 읽기에는 select 정책이 필요 없으므로,
-- 해당 레시피 작성자만 자기 폴더를 조회할 수 있게 좁힌다 (전체 파일 목록 노출 방지).
create policy "recipe-images: 작성자만 조회" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'recipe-images'
    and public.is_recipe_author(((storage.foldername(name))[1])::uuid)
  );
