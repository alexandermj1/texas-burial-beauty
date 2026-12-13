SELECT arm, first_metro, count() visits, sum(seen) forms_seen, sum(answered) first_answers, sum(contact) contact_steps, sum(saved) saved_enquiries, sum(phone) phone_taps, sum(onward) onward_visits, sum(profile) cemetery_visits, sum(buy) buy_visits, sum(sell) sell_visits, sum(film) film_plays
FROM (
 SELECT a.session_id, a.arm, a.first_metro, a.seen, a.answered, a.contact, a.saved, a.phone, a.film,
 max(p.event_time > a.started AND p.url_path != a.origin AND NOT startsWith(p.url_path,'/thank-you')) onward,
 max(p.event_time > a.started AND startsWith(p.url_path,'/cemeteries/')) profile,
 max(p.event_time > a.started AND p.url_path='/buy') buy,
 max(p.event_time > a.started AND p.url_path='/sell') sell
 FROM (
  SELECT session_id, argMinIf(layout,event_time,stage='assigned') arm, argMinIf(metro,event_time,stage='assigned') first_metro,
  minIf(event_time,stage='assigned') started, argMinIf(url_path,event_time,stage='assigned') origin,
  max(stage='form_seen') seen, max(stage='answered') answered, max(stage='contact') contact, max(stage='saved') saved, max(stage='phone') phone,
  max(event_name='project.video_played' AND startsWith(url_path,'/cemetery-plots-for-sale-')) film
  FROM (
   SELECT c.session_id AS session_id,c.event_time AS event_time,v.url_path AS url_path,c.event_name AS event_name, JSONExtractString(properties_json,'arm') layout, JSONExtractString(properties_json,'metro') metro, JSONExtractString(properties_json,'stage') stage
   FROM custom_events c LEFT JOIN page_views v ON c.page_view_id=v.page_view_id AND c.session_id=v.session_id WHERE c.is_bot=false AND c.event_name IN ('project.metro_trial','project.video_played')
  ) e GROUP BY session_id HAVING countIf(stage='assigned')>0 AND uniqExactIf(layout,stage='assigned')=1
 ) a LEFT JOIN (SELECT session_id,event_time,url_path FROM page_views WHERE is_bot=false) p ON a.session_id=p.session_id
 GROUP BY a.session_id,a.arm,a.first_metro,a.seen,a.answered,a.contact,a.saved,a.phone,a.film
) visits_by_arm GROUP BY arm,first_metro ORDER BY arm,first_metro
