const bcrypt=require('bcryptjs');

async function seedData(pool){
  const [adminRows]=await pool.query("SELECT id FROM users WHERE email='admin@library.local'");
  const adminId=adminRows[0]?.id;
  if(!adminId)return;

  const categories=['Computer Science','Engineering','Literature','Science','Business','History','Mathematics','Law','Medicine','Arts'];
  const categoryIds=[];
  for(const name of categories){await pool.execute('INSERT IGNORE INTO categories(name) VALUES(?)',[name]);const[[row]]=await pool.query('SELECT id FROM categories WHERE name=?',[name]);categoryIds.push(row.id);}

  const publishers=['Pearson','MIT Press','McGraw-Hill','Oxford University Press','Penguin','Springer','Cambridge University Press','HarperCollins','Cengage','Academic Press'];
  const publisherIds=[];
  for(const name of publishers){await pool.execute('INSERT IGNORE INTO publishers(name) VALUES(?)',[name]);const[[row]]=await pool.query('SELECT id FROM publishers WHERE name=?',[name]);publisherIds.push(row.id);}

  const subjects=['Algorithms','Programming','Networks','Management','Physics','History','Literature','Calculus','Law','Healthcare','Design','Statistics'];
  const subjectIds=[];
  for(const name of subjects){await pool.execute('INSERT IGNORE INTO subjects(name) VALUES(?)',[name]);const[[row]]=await pool.query('SELECT id FROM subjects WHERE name=?',[name]);subjectIds.push(row.id);}

  const books=[
    ['Introduction to Algorithms','9780262046305','Thomas H. Cormen','Computer Science','Classic algorithms and data structures',1312,2022],
    ['Clean Code','9780132350884','Robert C. Martin','Computer Science','Writing maintainable software',464,2008],
    ['Design Patterns','9780201633610','Erich Gamma','Computer Science','Reusable object-oriented design',416,1994],
    ['The Pragmatic Programmer','9780135957059','David Thomas','Computer Science','Practical software craftsmanship',352,2019],
    ['Artificial Intelligence','9780136042594','Stuart Russell','Computer Science','Modern approaches to intelligent systems',1152,2021],
    ['Computer Networks','9780132126953','Andrew S. Tanenbaum','Computer Science','Principles of network communication',960,2021],
    ['Database System Concepts','9780073523323','Abraham Silberschatz','Computer Science','Database theory and implementation',1376,2019],
    ['Operating System Concepts','9781119800361','Abraham Silberschatz','Computer Science','Core operating system principles',976,2021],
    ['Principles of Marketing','9781292251604','Philip Kotler','Business','Fundamentals of modern marketing',752,2019],
    ['Financial Accounting','9781260571266','Jerry Weygandt','Business','Accounting concepts and practice',816,2021],
    ['Project Management','9781292263935','Jeffrey Pinto','Business','Managing projects and portfolios',608,2020],
    ['Business Analytics','9781292405904','James Evans','Business','Data-driven business decisions',576,2021],
    ['The Great Gatsby','9780743273565','F. Scott Fitzgerald','Literature','A novel of ambition and tragedy',180,2004],
    ['To Kill a Mockingbird','9780061120084','Harper Lee','Literature','Justice and childhood in the American South',336,2006],
    ['1984','9780451524935','George Orwell','Literature','A dystopian political novel',328,1990],
    ['Pride and Prejudice','9780141439518','Jane Austen','Literature','Classic romantic social satire',432,2002],
    ['The Odyssey','9780140268867','Homer','Literature','Ancient epic journey',560,1999],
    ['A Brief History of Time','9780553380163','Stephen Hawking','Science','Black holes and the origin of the universe',212,1998],
    ['The Selfish Gene','9780198788607','Richard Dawkins','Science','Evolution and gene-centered biology',496,2016],
    ['Cosmos','9780345539434','Carl Sagan','Science','An illustrated journey through space',384,2013],
    ['Physics for Scientists','9780136249556','Paul Tipler','Science','Classical and modern physics',1464,2021],
    ['Calculus','9780357113462','James Stewart','Mathematics','Differential and integral calculus',1296,2020],
    ['Introduction to Statistics','9781319116134','David Freedman','Mathematics','Probability and statistical reasoning',720,2017],
    ['Linear Algebra','9781316508305','David Poole','Mathematics','Linear systems and vector spaces',648,2021],
    ['World History','9781457628469','William Duiker','History','Global historical developments',864,2018],
    ['The Civilizations of Europe','9780393924762','Peter Stearns','History','European social and cultural history',528,2016],
    ['Engineering Mechanics','9780133915426','Russell Hibbeler','Engineering','Statics and dynamics',1344,2015],
    ['The Art of Strategy','9780393339777','Avinash Dixit','Business','Strategic decision making',512,2010]
  ];

  for(let i=0;i<books.length;i++){
    const[title,isbn,author,categoryName,description,pages,year]=books[i];
    const categoryId=categoryIds[categories.indexOf(categoryName)]||categoryIds[0];
    const publisherId=publisherIds[i%publisherIds.length];
    await pool.execute('INSERT IGNORE INTO authors(name) VALUES(?)',[author]);
    await pool.execute('INSERT IGNORE INTO subjects(name) VALUES(?)',[subjects[i%subjects.length]]);
    const[existing]=await pool.query('SELECT id FROM books WHERE isbn=?',[isbn]);
    let bookId;
    if(existing.length){bookId=existing[0].id;}else{
      const[result]=await pool.execute(`INSERT INTO books(isbn,title,edition,publication_year,pages,language,description,category_id,publisher_id,subject_id,classification_number,acquisition_source,acquisition_cost,purchase_date,status,created_by)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,[isbn,title,i%3===0?'5th':i%3===1?'3rd':'2nd',year,pages,'English',description,categoryId,publisherId,subjectIds[i%subjectIds.length],`${categoryName.substring(0,2).toUpperCase()}-${String(i+1).padStart(3,'0')}`,'Library acquisition',(40+(i*3.75)).toFixed(2),`2024-${String((i%12)+1).padStart(2,'0')}-10`,`active`,adminId]);
      bookId=result.insertId;
      const[[authorRow]]=await pool.query('SELECT id FROM authors WHERE name=?',[author]);
      await pool.execute('INSERT IGNORE INTO book_authors(book_id,author_id) VALUES(?,?)',[bookId,authorRow.id]);
    }
    const [[copyCount]]=await pool.query('SELECT COUNT(*) c FROM book_copies WHERE book_id=?',[bookId]);
    if(copyCount.c<3){
      const prefix=title.substring(0,2).toUpperCase().replace(/[^A-Z]/g,'X');
      for(let copy=copyCount.c+1;copy<=3;copy++){
        const code=`${prefix}-${String(bookId).padStart(3,'0')}-${String(copy).padStart(2,'0')}`;
        await pool.execute('INSERT IGNORE INTO book_copies(book_id,copy_code,status,condition_status,location,shelf) VALUES(?,?,?,?,?,?)',[bookId,code,copy===2&&i%7===0?'damaged':'available',copy===3&&i%5===0?'fair':'good',i%2?'East Reading Hall':'Main Library',`${String.fromCharCode(65+(i%6))}-${String((i%20)+1).padStart(2,'0')}`]);
      }
    }
  }

  const [roleStudent]=await pool.query("SELECT id FROM roles WHERE name='student'");
  const [roleStaff]=await pool.query("SELECT id FROM roles WHERE name='staff'");
  const [roleLibrarian]=await pool.query("SELECT id FROM roles WHERE name='librarian'");
  const studentPassword=await bcrypt.hash('Student@123',10);
  const staffPassword=await bcrypt.hash('Staff@123',10);

  const firstNames=['Ahmed','Fatima','Mohammed','Aisha','Omar','Zainab','Hassan','Maryam','Abdullah','Sana','Yusuf','Layla','Ibrahim','Noor','Sara','Daniel','Grace','Ali','Mariam','Khaled'];
  const lastNames=['Hassan','Ali','Yusuf','Farah','Nur','Mohamed','Ibrahim','Ahmed','Sheikh','Rahman','Vance','Becker','Lindquist','Fernandez','Miller','Wilson','Taylor','Khan','Patel','Johnson'];
  for(let i=0;i<80;i++){
    const identifier=`STU${String(i+1).padStart(4,'0')}`;
    const email=`student${i+1}@library.local`;
    const [exists]=await pool.query('SELECT id FROM users WHERE identifier=? OR email=?',[identifier,email]);
    if(!exists.length){const name=`${firstNames[i%firstNames.length]} ${lastNames[(i*3)%lastNames.length]}`;await pool.execute('INSERT INTO users(identifier,name,email,password_hash,role_id,status,phone,department) VALUES(?,?,?,?,?,?,?,?)',[identifier,name,email,studentPassword,roleStudent[0].id,i%11===0?'inactive':'active',`+1 555 ${String(100+i).padStart(3,'0')}`,['Computer Science','Engineering','Business','Arts','Law'][i%5]]);}
  }

  for(let i=0;i<12;i++){
    const identifier=`STAFF${String(i+1).padStart(3,'0')}`;
    const email=`staff${i+1}@library.local`;
    const [exists]=await pool.query('SELECT id FROM users WHERE identifier=? OR email=?',[identifier,email]);
    if(!exists.length)await pool.execute('INSERT INTO users(identifier,name,email,password_hash,role_id,status,phone,department) VALUES(?,?,?,?,?,?,?,?)',[identifier,email.split('@')[0].replace(/\d/g,' ').trim().replace(/\b\w/g,c=>c.toUpperCase()),email,staffPassword,roleStaff[0].id,'active',`+1 555 ${String(200+i).padStart(3,'0')}`,['Computer Science','Engineering','Business','Arts','Library'][i%5]]);
  }

  for(let i=0;i<4;i++){
    const identifier=`LIB${String(i+1).padStart(3,'0')}`;
    const email=`librarian${i+1}@library.local`;
    const [exists]=await pool.query('SELECT id FROM users WHERE identifier=? OR email=?',[identifier,email]);
    if(!exists.length)await pool.execute('INSERT INTO users(identifier,name,email,password_hash,role_id,status,phone,department) VALUES(?,?,?,?,?,?,?,?)',[identifier,`Librarian ${i+1}`,email,staffPassword,roleLibrarian[0].id,'active','+1 555 300','Library Operations']);
  }

  const [students]=await pool.query("SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='student' LIMIT 80");
  const [librarians]=await pool.query("SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='librarian'");
  const [allCopies]=await pool.query("SELECT bc.id FROM book_copies bc WHERE bc.status='available' LIMIT 120");
  if(students.length&&librarians.length&&allCopies.length){
    const [[borrowCount]]=await pool.query('SELECT COUNT(*) c FROM borrowings');
    if(borrowCount.c<30){
      for(let i=0;i<36;i++){
        const student=students[i%students.length];
        const librarian=librarians[i%librarians.length]||librarians[0];
        const copy=allCopies[i%allCopies.length];
        const daysAgo=(i*3)%75;
        const borrowedAt=new Date(Date.now()-daysAgo*86400000);
        const dueAt=new Date(borrowedAt.getTime()+14*86400000);
        const transaction=`BOR-DEMO-${String(i+1).padStart(4,'0')}`;
        const [existing]=await pool.query('SELECT id FROM borrowings WHERE transaction_number=?',[transaction]);
        if(!existing.length){
          const[result]=await pool.execute('INSERT INTO borrowings(user_id,librarian_id,transaction_number,borrowed_at,due_at,status) VALUES(?,?,?,?,?,?)',[student.id,librarian.id,transaction,borrowedAt,dueAt,i%5===0?'returned':'open']);
          await pool.execute('INSERT IGNORE INTO borrowing_items(borrowing_id,copy_id,due_at,returned_at,status) VALUES(?,?,?,?,?)',[result.insertId,copy.id,dueAt,i%5===0?new Date(dueAt.getTime()-2*86400000):null,i%5===0?'returned':'borrowed']);
          if(i%5!==0)await pool.execute('UPDATE book_copies SET status="borrowed" WHERE id=?',[copy.id]);
        }
      }
    }
  }

  const [borrowedItems]=await pool.query('SELECT bi.id,bi.borrowing_id,bi.due_at,b.user_id FROM borrowing_items bi JOIN borrowings b ON b.id=bi.borrowing_id WHERE bi.status="borrowed" LIMIT 20');
  for(let i=0;i<8&&i<borrowedItems.length;i++){
    const item=borrowedItems[i];
    const days=Math.abs(new Date(item.due_at)-Date.now())/86400000;
    if(item.due_at<Date.now()){
      await pool.execute('INSERT INTO fines(user_id,borrowing_item_id,type,amount,status,reason) VALUES(?,?,?,?,?,?)',[item.user_id,item.id,'overdue',(Math.max(1,days)*1).toFixed(2),'unpaid','Overdue borrowing charge']);
    }
  }

  const [booksRows]=await pool.query('SELECT id FROM books LIMIT 25');
  for(let i=0;i<20&&i<students.length;i++){
    const book=booksRows[i%booksRows.length];
    if(!book)continue;
    const [active]=await pool.query('SELECT id FROM reservations WHERE user_id=? AND book_id=? AND status IN ("pending","available")',[students[i].id,book.id]);
    if(!active.length)await pool.execute('INSERT INTO reservations(user_id,book_id,queue_position,status,reserved_at,expires_at) VALUES(?,?,?,?,DATE_SUB(CURRENT_TIMESTAMP,INTERVAL ? DAY),DATE_ADD(CURRENT_TIMESTAMP,INTERVAL 3 DAY))',[students[i].id,book.id,(i%4)+1,i%6===0?'available':'pending',(i%10)+1]);
  }

  const assets=[['Dell Latitude Laptop','AST-LAP-001','Computer','Main IT Desk','excellent','active'],['HP LaserJet Printer','AST-PRN-001','Printer','Ground Floor','good','active'],['Epson Document Scanner','AST-SCN-001','Scanner','Circulation Desk','good','active'],['Projector Epson EB-X','AST-PRO-001','Projector','Lecture Room','good','maintenance'],['Reading Desk','AST-DES-001','Furniture','East Reading Hall','good','active'],['Library PC','AST-PC-001','Computer','Digital Library','fair','active']];
  for(const asset of assets)await pool.execute('INSERT IGNORE INTO library_assets(name,asset_code,type,location,condition_status,status) VALUES(?,?,?,?,?,?)',asset);

  for(let i=1;i<=4;i++){
    const[roomRows]=await pool.query('SELECT id FROM reading_rooms WHERE name=?',[`Study Room ${i}`]);let roomId;
    if(!roomRows.length){const[result]=await pool.execute('INSERT INTO reading_rooms(name,capacity,status) VALUES(?,?,?)',[`Study Room ${i}`,i*8,'open']);roomId=result.insertId;}else roomId=roomRows[0].id;
    for(let seat=1;seat<=i*4;seat++)await pool.execute('INSERT IGNORE INTO study_seats(room_id,seat_code,status) VALUES(?,?,?)',[roomId,`R${i}-S${String(seat).padStart(2,'0')}`,seat%9===0?'reserved':'available']);
  }

  for(let i=0;i<24;i++){const name=i<16?`${firstNames[i%firstNames.length]} ${lastNames[i%lastNames.length]}`:`Visitor ${i+1}`;const checkOut=i%3===0?new Date(Date.now()-((i%8)+1)*3600000):null;await pool.execute('INSERT INTO visitor_logs(visitor_name,visitor_type,check_in,check_out,method) VALUES(?,?,DATE_SUB(CURRENT_TIMESTAMP,INTERVAL ? HOUR),?,?)',[name,i%8===0?'student':i%11===0?'staff':'visitor',(i%12)+2,checkOut,i%5===0?'qr':'manual']);}

  await pool.execute("DELETE FROM digital_resources WHERE file_path LIKE '/uploads/digital/%' AND title IN ('Research Methodology Handbook','Student Library Guide','Database Systems Lecture','Academic Journal Volume 12')");
  const fallbackDigital=[
    ['Alice\'s Adventures in Wonderland','11','Literature'],['The Adventures of Sherlock Holmes','1661','Mysteries'],['Pride and Prejudice','1342','Literature'],['Frankenstein','84','Science Fiction'],['The Great Gatsby','64317','Literature'],['Dracula','345','Horror'],['The Adventures of Tom Sawyer','74','Literature'],['Adventures of Huckleberry Finn','76','Literature'],['The Scarlet Letter','33','Literature'],['A Tale of Two Cities','98','Literature'],['The Time Machine','35','Science Fiction'],['The War of the Worlds','36','Science Fiction'],['The Picture of Dorian Gray','174','Literature'],['Jane Eyre','1260','Literature'],['Wuthering Heights','768','Literature'],['Moby-Dick','2701','Literature'],['Crime and Punishment','2554','Literature'],['The Brothers Karamazov','28054','Literature'],['War and Peace','2600','History'],['The Idiot','2638','Literature'],['Anna Karenina','1399','Literature'],['The Count of Monte Cristo','1184','Literature'],['Les Miserables','135','Literature'],['The Three Musketeers','1257','Literature'],['Great Expectations','1400','Literature'],['David Copperfield','766','Literature'],['Oliver Twist','730','Literature'],['A Christmas Carol','46','Literature'],['The Strange Case of Dr Jekyll and Mr Hyde','43','Literature'],['The Wonderful Wizard of Oz','55','Children'],['Peter Pan','16','Children'],['Little Women','514','Literature'],['Anne of Green Gables','45','Literature'],['Treasure Island','120','Adventure'],['Kidnapped','421','Adventure'],['The Call of the Wild','215','Adventure'],['White Fang','910','Adventure'],['The Jungle Book','35997','Children'],['Grimm\'s Fairy Tales','2591','Children'],['The Arabian Nights','27877','Literature'],['The Odyssey','1727','Classics'],['The Iliad','6130','Classics'],['Beowulf','16328','Classics'],['The Divine Comedy','1009','Poetry'],['Paradise Lost','20','Poetry'],['Leaves of Grass','1322','Poetry'],['The Republic','1497','Philosophy'],['Meditations','2680','Philosophy'],['The Prince','1232','Political Science'],['The Communist Manifesto','61','Political Science'],['Democracy in America','815','Political Science'],['The Wealth of Nations','3300','Economics'],['An Inquiry into the Nature and Causes of the Wealth of Nations','3300','Economics'],['Common Sense','147','Political Science'],['The Art of War','132','Military'],['The Interpretation of Dreams','66000','Psychology'],['The Origin of Species','2009','Science'],['The Descent of Man','2300','Science'],['The Expression of the Emotions in Man and Animals','1227','Science'],['Relativity: The Special and General Theory','30155','Science'],['A Brief History of Time','123456789','Science'],['The Autobiography of Benjamin Franklin','20203','Biography'],['Narrative of the Life of Frederick Douglass','23','History'],['The Life and Adventures of Sherlock Holmes','1661','Mysteries'],['Walden','205','Philosophy'],['Self-Reliance','63176','Philosophy'],['The Souls of Black Folk','408','History'],['Up from Slavery','2376','Biography'],['The Federalist Papers','18','Political Science'],['On Liberty','34901','Political Science'],['Utilitarianism','11224','Philosophy'],['The Social Contract','46333','Political Science'],['The Republic of Plato','1497','Philosophy'],['Ethics','3800','Philosophy'],['Beyond Good and Evil','4363','Philosophy'],['Thus Spoke Zarathustra','1998','Philosophy'],['The Problems of Philosophy','5827','Philosophy'],['Pragmatism','17957','Philosophy'],['Essays of Michel de Montaigne','3600','Essays'],['Selected Essays','3716','Essays'],['The Essays of Francis Bacon','56463','Essays'],['A Modest Proposal','1080','Satire'],['Candide','19942','Satire'],['Gulliver\'s Travels','829','Satire'],['Don Quixote','996','Literature'],['Faust','2229','Literature'],['Hamlet','1524','Drama'],['Macbeth','1797','Drama'],['Romeo and Juliet','1513','Drama'],['Othello','1531','Drama'],['The Tragedy of Julius Caesar','1785','Drama'],['The Merchant of Venice','1515','Drama'],['Pygmalion','3825','Drama'],['The Importance of Being Earnest','844','Drama'],['Heart of Darkness','526','Literature'],['Siddhartha','2500','Literature'],['The Metamorphosis','5200','Literature'],['The Trial','7849','Literature'],['Persuasion','105','Literature'],['Northanger Abbey','121','Literature'],['Emma','158','Literature'],['Sense and Sensibility','161','Literature'],['The Turn of the Screw','209','Literature']
  ];
  let digitalItems=[];
  try{
    for(let page=1;page<=4&&digitalItems.length<100;page++){
      const response=await fetch(`https://gutendex.com/books/?page=${page}&sort=popular`);
      if(!response.ok)continue;
      const payload=await response.json();
      for(const book of payload.results||[]){
        if(digitalItems.length>=100)break;
        const formats=book.formats||{};
        const filePath=formats['application/pdf']||formats['application/epub+zip']||formats['text/plain; charset=utf-8']||null;
        if(!filePath||!book.title)continue;
        digitalItems.push([book.title,'ebook',book.subjects?.[0]||'General',filePath,'public']);
      }
    }
  }catch(_error){digitalItems=[];}
  if(digitalItems.length<100){
    digitalItems=fallbackDigital.map(([title,id,category])=>[title,'ebook',category,`https://www.gutenberg.org/ebooks/${id}`,'public']);
  }
  for(const item of digitalItems.slice(0,100)){const [exists]=await pool.query('SELECT id FROM digital_resources WHERE title=?',[item[0]]);if(!exists.length)await pool.execute('INSERT INTO digital_resources(title,resource_type,category,file_path,access_level,uploaded_by) VALUES(?,?,?,?,?,?)',[item[0],item[1],item[2],item[3],item[4],adminId]);}

  if(students.length){const requests=[['Introduction to Data Science','Joel Grus','9781491901427','Needed for data science course'],['Systems Performance','Brendan Gregg','9780136820154','Required for system administration'],['Modern Cryptography','Jonathan Katz','9780691161787','Advanced security reference']];for(let i=0;i<requests.length;i++){const [exists]=await pool.query('SELECT id FROM acquisition_requests WHERE title=?',[requests[i][0]]);if(!exists.length)await pool.execute('INSERT INTO acquisition_requests(user_id,title,author,isbn,reason,status) VALUES(?,?,?,?,?,?)',[students[i].id,requests[i][0],requests[i][1],requests[i][2],requests[i][3],i%2?'pending':'approved']);}}
}

module.exports={seedData};
