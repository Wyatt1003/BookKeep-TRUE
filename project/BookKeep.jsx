import {useEffect,useState} from "react";

const key="reading-tracker-books",accountKey="reading-tracker-accounts",currentKey="reading-tracker-current-account";
const num=(v,min,max=Infinity)=>Math.min(Math.max(Math.trunc(Number(v)||0),min),max);
const styles={
	body:{fontFamily:"system-ui, sans-serif",margin:0,minHeight:"100vh",background:"linear-gradient(135deg, #f7f4ec 0%, #edf5f1 100%)",color:"#26352f"},
	main:{maxWidth:980,margin:"auto",padding:"1.25rem"},header:{position:"relative",overflow:"hidden",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.25rem",padding:"1.25rem 1.5rem",borderRadius:"18px",background:"#244a3a",color:"#fff"},
	headerTitle:{position:"relative",zIndex:1,margin:0,fontFamily:'Georgia, "Times New Roman", serif',fontSize:"clamp(1.8rem, 5vw, 3rem)",lineHeight:1},
	headerShape:{position:"absolute",right:"18%",top:"-42px",width:"90px",height:"90px",borderRadius:"50%",background:"#e8a857",opacity:.9},headerShapeSmall:{position:"absolute",right:"7%",bottom:"-28px",width:"75px",height:"75px",transform:"rotate(45deg)",borderRadius:"12px",background:"#75a99a"},
	card:{marginBottom:"1.25rem",padding:"1.25rem",border:"1px solid #dde6df",borderRadius:"16px",background:"#fff",boxShadow:"0 8px 24px rgba(38,53,47,.08)"},accountCard:{maxWidth:520,margin:"2rem auto"},
	form:{display:"flex",flexWrap:"wrap",gap:".65rem",alignItems:"center",marginBottom:".75rem"},
	row:{display:"flex",flexWrap:"wrap",gap:".65rem",alignItems:"center",marginBottom:".75rem",padding:".85rem",borderLeft:"5px solid #e8a857",borderRadius:"10px",background:"#f8faf7"},
	titleSearch:{position:"relative"},suggestions:{position:"absolute",zIndex:5,top:"100%",left:0,right:0,margin:".25rem 0 0",padding:".35rem",listStyle:"none",border:"1px solid #d7e0da",borderRadius:"10px",background:"#fff",boxShadow:"0 8px 20px rgba(38,53,47,.14)",maxHeight:"220px",overflowY:"auto"},
	suggestionButton:{width:"100%",textAlign:"left",padding:".55rem .65rem",border:0,borderRadius:"7px",background:"transparent",color:"#26352f",cursor:"pointer"},
	sectionHeader:{display:"flex",alignItems:"center",gap:".65rem",margin:"0 0 1rem",color:"#244a3a"},sectionAccent:{flex:"0 0 28px",width:"28px",height:"12px",borderRadius:"999px",background:"linear-gradient(90deg,#e8a857 0 55%,#75a99a 55%)"},
	input:{font:"inherit",padding:".55rem .7rem",border:"1px solid #bfcac3",borderRadius:"8px",background:"#fff",color:"#26352f"},numberInput:{width:"5.5rem"},
	button:{font:"inherit",fontWeight:700,padding:".55rem .8rem",border:0,borderRadius:"999px",background:"#244a3a",color:"#fff",cursor:"pointer"},
	secondaryButton:{font:"inherit",padding:".45rem .75rem",border:"1px solid #244a3a",borderRadius:"999px",background:"transparent",color:"#244a3a",cursor:"pointer"},
	profile:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.25rem",padding:".75rem 1rem",borderRadius:"12px",background:"#e7f0eb",color:"#244a3a"},
};
const hash=async password=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(password)))].map(b=>b.toString(16).padStart(2,"0")).join("");

export default function BookKeep(){
	const [accounts,setAccounts]=useState(()=>{try{return JSON.parse(localStorage.getItem(accountKey)||"[]")}catch{return[]}}),
		[account,setAccount]=useState(()=>localStorage.getItem(currentKey)||""),
		[accountMode,setAccountMode]=useState("create"),
		[name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),
		[accountError,setAccountError]=useState("");
	const [books,setBooks]=useState(()=>{
		try{
			const saved=JSON.parse(localStorage.getItem(key)||"[]");
			return Array.isArray(saved)?saved.map(b=>({...b,totalPages:b.totalPages===""?"":num(b.totalPages,1),pagesRead:(b.pagesRead??b.progress)===""?"":num(b.pagesRead??b.progress,0,num(b.totalPages,1))})):[];
		}catch{return[]}
	});
	const [title,setTitle]=useState(""),[selectedAuthor,setSelectedAuthor]=useState(""),
		[read,setRead]=useState("0"),[total,setTotal]=useState("1"),
		[titleSuggestions,setTitleSuggestions]=useState([]),[suggestionsError,setSuggestionsError]=useState(""),
		[titleError,setTitleError]=useState("");

	useEffect(()=>localStorage.setItem(key,JSON.stringify(books)),[books]);
	useEffect(()=>localStorage.setItem(accountKey,JSON.stringify(accounts)),[accounts]);
	useEffect(()=>{account?localStorage.setItem(currentKey,account):localStorage.removeItem(currentKey)},[account]);
	useEffect(()=>{
		const query=title.trim();
		if(query.length<2){setTitleSuggestions([]);setSuggestionsError("");return}

		const controller=new AbortController();
		const timeout=setTimeout(async()=>{
			try{
				const response=await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=6&fields=key,title,author_name,number_of_pages_median`,{signal:controller.signal});
				if(!response.ok)throw new Error(`Book search failed (${response.status}).`);
				const data=await response.json(),savedTitles=new Set(books.map(b=>b.title.trim().toLowerCase())),seenTitles=new Set();
				const uniqueDocs=Array.isArray(data.docs)?data.docs.filter(book=>{
					const normalized=book.title?.trim().toLowerCase();
					if(!normalized||savedTitles.has(normalized)||seenTitles.has(normalized))return false;
					seenTitles.add(normalized);return true;
				}):[];
				setTitleSuggestions(uniqueDocs);
				setSuggestionsError("");
			}catch(error){
				if(error instanceof Error&&error.name==="AbortError")return;
				setTitleSuggestions([]);
				setSuggestionsError("Book suggestions could not be loaded.");
			}
		},300);

		return()=>{clearTimeout(timeout);controller.abort()};
	},[title,books]);
	useEffect(()=>{
		const previous={};
		for(const property of Object.keys(styles.body)){previous[property]=document.body.style[property];document.body.style[property]=styles.body[property]}
		return()=>{
			for(const property of Object.keys(styles.body))document.body.style[property]=previous[property];
		};
	},[]);

	const submitAccount=async e=>{
		e.preventDefault();
		setAccountError("");
		const cleanEmail=email.trim().toLowerCase();
		if(!cleanEmail||password.length<6){setAccountError("Enter an email and a password of at least 6 characters.");return}
		const digest=await hash(password);
		if(accountMode==="create"){
			if(!name.trim()){setAccountError("Enter a name.");return}
			if(accounts.some(a=>a.email===cleanEmail)){setAccountError("An account with that email already exists.");return}
			const newAccount={id:String(Date.now()+Math.random()),name:name.trim(),email:cleanEmail,password:digest};
			setAccounts(a=>[...a,newAccount]);setAccount(newAccount.id);
		}else{
			const found=accounts.find(a=>a.email===cleanEmail&&a.password===digest);
			if(!found){setAccountError("Email or password is incorrect.");return}
			setAccount(found.id);
		}
		setName("");setEmail("");setPassword("");
	};

	const add=e=>{
		e.preventDefault();
		const cleanTitle=title.trim();
		if(!cleanTitle){setTitleError("Enter a book title.");return}
		if(books.some(b=>b.title.trim().toLowerCase()===cleanTitle.toLowerCase())){setTitleError("That book is already in your list.");return}
		const t=num(total,1),r=num(read,0,t);
		setBooks(b=>[...b,{id:Date.now()+Math.random(),title:cleanTitle,author:selectedAuthor,pagesRead:r,totalPages:t}]);
		setTitle("");setSelectedAuthor("");setRead("0");setTotal("1");setTitleError("");
	};
	const edit=(id,field,value)=>setBooks(bs=>bs.map(b=>{
		if(b.id!==id)return b;
		if(field==="totalPages"){
			if(value==="")return{...b,totalPages:""};
			const t=num(value,1);
			return{...b,totalPages:t,pagesRead:b.pagesRead===""?"":Math.min(num(b.pagesRead,0),t)};
		}
		return{...b,pagesRead:value===""?"":num(value,0,num(b.totalPages,1))};
	}));
	const user=accounts.find(a=>a.id===account);
	const creating=accountMode==="create";

	return(
		<main style={styles.main}>
			<header style={styles.header}>
				<h1 style={styles.headerTitle}>Reading Tracker</h1>
				<div aria-hidden="true" style={styles.headerShape}/><div aria-hidden="true" style={styles.headerShapeSmall}/>
			</header>
			{!user?(
				<section style={{...styles.card,...styles.accountCard}}>
					<h2 style={styles.sectionHeader}><span aria-hidden="true" style={styles.sectionAccent}/>{creating?"Create account":"Log in"}</h2>
					<form onSubmit={submitAccount} style={styles.form}>
						{creating&&<input style={styles.input} aria-label="Name" placeholder="Name" value={name} onChange={e=>setName(e.target.value)}/>}
						<input style={styles.input} aria-label="Email" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
						<input style={styles.input} aria-label="Password" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/>
						<button style={styles.button}>{creating?"Create account":"Log in"}</button>
					</form>
					{accountError&&<p role="alert">{accountError}</p>}
					<button style={styles.secondaryButton} type="button" onClick={()=>{setAccountMode(creating?"login":"create");setAccountError("")}}>{creating?"I already have an account":"Create a new account"}</button>
				</section>
			):(
				<>
					<div style={styles.profile}>
						<strong>Signed in as {user.name}</strong>
						<button style={styles.secondaryButton} type="button" onClick={()=>setAccount("")}>Log out</button>
					</div>
					<section style={styles.card}>
						<h2 style={styles.sectionHeader}><span aria-hidden="true" style={styles.sectionAccent}/>My books</h2>
						<form onSubmit={add} style={styles.form}>
							<label style={styles.titleSearch}>
								Title
								<input style={{...styles.input,display:"block",marginTop:".25rem",minWidth:"230px"}} value={title} onChange={e=>{setTitle(e.target.value);setSelectedAuthor("");setTitleError("")}} placeholder="Search by title" autoComplete="off"/>
								{titleError&&<p role="alert" style={{margin:".35rem 0 0",color:"#a33a32"}}>{titleError}</p>}
								{(titleSuggestions.length>0||suggestionsError)&&(
									<>
										{suggestionsError&&<p role="alert">{suggestionsError}</p>}
										{titleSuggestions.length>0&&(
											<ul style={styles.suggestions}>
												{titleSuggestions.map(book=><li key={book.key}>
													<button type="button" style={styles.suggestionButton} onClick={()=>{setTitle(book.title);setSelectedAuthor(Array.isArray(book.author_name)?book.author_name.join(", "):"");setTotal(String(num(book.number_of_pages_median,1)));setTitleSuggestions([])}}>
														{book.title}{Array.isArray(book.author_name)&&book.author_name.length>0&&<span style={{color:"#64756c"}}> · {book.author_name.join(", ")}</span>}
													</button>
												</li>)}
											</ul>
										)}
									</>
								)}
							</label>
							<label>Pages read <input style={{...styles.input,...styles.numberInput}} type="number" min="0" value={read} onChange={e=>setRead(e.target.value)}/></label>
							<label>Total pages <input style={{...styles.input,...styles.numberInput}} type="number" min="1" value={total} onChange={e=>setTotal(e.target.value)}/></label>
							<button style={styles.button}>Add book</button>
						</form>
						{!books.length&&<p>No books yet. Add one above.</p>}
						{books.map(b=>{
							const totalPages=num(b.totalPages,1),pagesRead=num(b.pagesRead,0,totalPages);
							return <div style={styles.row} key={b.id}>
								<strong>{b.title}{b.author&&<span style={{fontWeight:400,color:"#64756c"}}> · {b.author}</span>}</strong>
								<label>Read <input style={{...styles.input,...styles.numberInput}} type="number" min="0" max={totalPages} value={b.pagesRead} onChange={e=>edit(b.id,"pagesRead",e.target.value)}/></label>
								<label>of <input style={{...styles.input,...styles.numberInput}} type="number" min="1" value={b.totalPages} onChange={e=>edit(b.id,"totalPages",e.target.value)}/></label>
								<progress value={pagesRead} max={totalPages}/><span>{Math.round(pagesRead/totalPages*100)}%</span>
								<button style={styles.button} type="button" onClick={()=>setBooks(bs=>bs.filter(x=>x.id!==b.id))}>Remove</button>
							</div>;
						})}
					</section>
				</>
			)}
		</main>
	);
}