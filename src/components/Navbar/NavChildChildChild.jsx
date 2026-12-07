import React, {useState} from 'react';
import {Link} from "react-router-dom";
import NavChildChildChildChild from "./NavChildChildChildChild";
import { toNewLatin, fixUzbekWords } from "../../utills/newLatin";

const NavChildChildChild = ({subChild, getCookie, setToggle, handlerTop, selectFontBig, selectFontSmall}) => {

  const [openTogChildChild, setOpenChildChild] = useState(false);

  const closeTogChildChild = () => {
    setOpenChildChild(prev => !prev);
    if(subChild?.type === "PAGE" || subChild?.type === "BLOGS") setToggle(false);
  }

  return(
        <li onClick={closeTogChildChild} className="menu-item menu-item-has-children">
            <Link to={subChild?.type === 'PAGE' 
                        ? "/page/"+subChild?.id
                        : subChild?.type === 'BLOGS' 
                        ? "/blogs/"+subChild?.id
                        : subChild?.type === "PARENT" 
                        ? "#"
                        : "" }
                        className={selectFontBig ? "fs-26 text-theme" : selectFontSmall ? 'text-theme' : 'fs-20 text-theme'} onClick={handlerTop}>
                {getCookie?.i18next === 'en' ? fixUzbekWords(subChild?.name_en, "en") :
                    getCookie?.i18next === 'uz' ? fixUzbekWords(subChild?.name_uz, "uz") :
                        getCookie?.i18next === 'oz' ? toNewLatin(subChild?.name_oz) : fixUzbekWords(subChild?.name_ru, "ru") }
            </Link>
            <ul style={openTogChildChild ? {display:'block'} : {display: 'none'}} className='custom sub-menu'>
                {subChild?.children && subChild?.children.map((lastChild, lastChildNumber) =>
                    <NavChildChildChildChild lastChild={lastChild} key={lastChildNumber} getCookie={getCookie} setToggle={setToggle} handlerTop={handlerTop} selectFontBig={selectFontBig} selectFontSmall={selectFontSmall}/>
                )}
            </ul>

        </li>
    )
}

export default NavChildChildChild